import { execFileSync, spawn } from "node:child_process"
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname } from "node:path"
import { fileURLToPath } from "node:url"
import { components as catalog } from "../sodium/registry/registry.ts"
import { affectedComponents, registryChanges, sitePreviewFiles } from "./component-checks.ts"
import { entryName, isKeyed } from "../sodium/scripts/definition-inputs.ts"

const fullSuite = [
  "format",
  "runner",
  "site",
  "registry",
  "mcp",
  "mcpBuild",
  "install",
  "build",
  "parity",
  "smoke",
  "motion",
  "playgrounds",
] as const
type CheckId = (typeof fullSuite)[number]

const tasks = {
  format: {
    name: "Format",
    command: "pnpm format:check && pnpm --dir sodium format:check && pnpm --dir sodium-mcp format:check",
  },
  runner: { name: "CI tests", command: "node --test tests/*.test.ts" },
  site: { name: "Site lint", command: "pnpm lint" },
  registry: { name: "Registry lint and tests", command: "pnpm lint && pnpm test:registry:built", cwd: "sodium" },
  mcp: { name: "MCP lint and unit tests", command: "pnpm lint && pnpm test", cwd: "sodium-mcp" },
  mcpBuild: { name: "MCP build", command: "pnpm build", cwd: "sodium-mcp" },
  build: { name: "Site build", command: "pnpm build" },
  install: { name: "Consumer installations", command: 'node tests/install.ts "$@"', cwd: "sodium" },
  parity: { name: "Parity build", command: "pnpm parity:build", cwd: "sodium" },
} satisfies Partial<Record<CheckId, Task>>

type CheckPlan = { checks: CheckId[]; components?: string[]; mcpSiteOnly?: boolean }
export const fullPlan: CheckPlan = { checks: [...fullSuite] }

const docsOnly = new Set([
  ".gitignore",
  "README.md",
  "AGENTS.md",
  "sodium/AGENTS.md",
  "sodium-mcp/AGENTS.md",
  "sodium/README.md",
  "sodium/DESIGN.md",
])
const checkScripts = /^scripts\/(checks|component-checks)\.ts$/
const previewScripts = new Set(["scripts/prerender.ts", "scripts/highlight-cache.ts"])

export function affectedPlan(files: string[], changes?: (path: string) => string[]): CheckPlan {
  const registryPaths: string[] = []
  const pageNames: string[] = []
  let allPreviews = false
  const selected = new Set<CheckId>()
  const select = (...ids: CheckId[]) => ids.forEach((id) => selected.add(id))
  const sitePages = (previews: boolean) => {
    select("site", "build", "smoke", "motion", "playgrounds")
    if (previews) allPreviews = true
  }
  let mcpChanged = false
  for (const file of files) {
    select("format")
    if (docsOnly.has(file) || file.startsWith("docs/")) continue
    if (file.startsWith("skills/") || file === "scripts/skills.ts") {
      select("site", "mcp", "mcpBuild", "runner", "build")
    } else if (file === "sodium-mcp/README.md") {
      select("build")
    } else if (/^tests\/[^/]+\.test\.ts$/.test(file) || checkScripts.test(file)) {
      select("runner", "site")
    } else if (file === "scripts/timer-budget.json") {
      select("site")
    } else if (file === "scripts/snapshots.ts") {
      select("runner", "site", "smoke")
    } else if (file === "scripts/site-docs.ts") {
      sitePages(false)
    } else if (file === "tests/site.ts" || previewScripts.has(file)) {
      sitePages(true)
    } else if (file.startsWith("sodium-mcp/tests/unit/") || file === "sodium-mcp/tests/refinements.ts") {
      select("mcp", "site")
    } else if (file === "playwright.config.ts") {
      mcpChanged = true
      sitePages(true)
      select("parity")
    } else if (file === "tests/mcp/smoke.spec.ts" || /^sodium-mcp\/(src|tests)\//.test(file)) {
      mcpChanged = true
      if (file.startsWith("sodium-mcp/")) select("mcp")
      select("site", "smoke")
    } else if (file.startsWith("tests/motion/") || file.startsWith("tests/playgrounds/")) {
      select("site", "build", file.startsWith("tests/motion/") ? "motion" : "playgrounds")
      allPreviews = true
    } else if (/^sodium\/(tests|bench)\//.test(file)) {
      select("registry")
      if (file.startsWith("sodium/tests/parity/")) {
        select("parity")
        allPreviews = true
      }
      if (file === "sodium/tests/install.ts") select("install")
    } else if (file.startsWith("sodium/registry/")) {
      select("registry", "install", "parity", "site", "smoke", "motion", "playgrounds")
      const path = file.slice("sodium/registry/".length)
      registryPaths.push(...(changes && isKeyed(path) ? changes(file) : [path]))
    } else if (changes && isKeyed(file)) {
      const names = changes(file).map(entryName)
      if (names.every((name) => name && catalog.some((item) => item.name === name))) {
        sitePages(false)
        pageNames.push(...(names as string[]))
      } else sitePages(true)
    } else if (file.startsWith("site/") || file === "index.html") {
      sitePages(sitePreviewFiles().has(file))
    } else if (file.startsWith("public/")) {
      sitePages(false)
    } else {
      return fullPlan
    }
  }
  if (selected.has("smoke")) select("build", "mcpBuild")
  const previews = selected.has("motion") || selected.has("playgrounds") || selected.has("parity")
  const fromRegistry = registryPaths.length ? affectedComponents(registryPaths) : []
  const components =
    !previews || allPreviews || !fromRegistry ? undefined : [...new Set([...fromRegistry, ...pageNames])]
  return {
    checks: fullSuite.filter((id) => selected.has(id)),
    ...(components && { components }),
    ...(selected.has("smoke") && !mcpChanged && { mcpSiteOnly: true }),
  }
}

export function changeSet(base: string, cwd = process.cwd()) {
  const git = (...args: string[]) => execFileSync("git", args, { cwd, encoding: "utf8", maxBuffer: 32 * 1024 * 1024 })
  const ref = git("rev-parse", "--verify", "--end-of-options", `${base}^{commit}`).trim()
  const ancestor = git("merge-base", ref, "HEAD").trim()
  const tracked = git("diff", "--name-only", "--no-renames", "-z", ancestor, "--")
  const untracked = git("ls-files", "--others", "--exclude-standard", "-z")
  return { files: (tracked + untracked).split("\0").filter(Boolean), ancestor, git }
}

export function planSince(base: string) {
  const { files, ancestor, git } = changeSet(base)
  const plan = affectedPlan(files, (file) => {
    const path = file.replace(/^sodium\/registry\//, "")
    try {
      return registryChanges(path, git("show", ancestor + ":" + file), readFileSync(file, "utf8"))
    } catch {
      return [path]
    }
  })
  console.log(`${files.length} changed path(s) since ${base}. Checks: ${plan.checks.join(", ") || "none"}`)
  if (plan.components)
    console.log(
      plan.components.length
        ? `Affected previews (${plan.components.length}): ${plan.components.join(", ")}`
        : "Affected previews: shared page checks only",
    )
  return plan
}

export type Stage = "static" | "browser"

type Task = { name: string; command: string; cwd?: string; env?: Record<string, string> }

function sh({ name, command, cwd, env }: Task, args: string[] = []) {
  const start = performance.now()
  return new Promise<boolean>((resolve) => {
    const child = spawn("bash", ["-c", command, "bash", ...args], {
      cwd,
      env: { ...process.env, ...env },
      stdio: ["ignore", "pipe", "pipe"],
    })
    const output: Buffer[] = []
    child.stdout.on("data", (chunk: Buffer) => output.push(chunk))
    child.stderr.on("data", (chunk: Buffer) => output.push(chunk))
    child.on("close", (code) => {
      const seconds = ((performance.now() - start) / 1000).toFixed(1)
      if (code === 0) console.log(`✓ ${name} (${seconds}s)`)
      else console.log(`✗ ${name} (${seconds}s)\n${Buffer.concat(output).toString().trimEnd()}\n`)
      resolve(code === 0)
    })
  })
}

const specs = {
  smoke: ["mcp", "tests/mcp/smoke.spec.ts"],
  motion: ["motion", "tests/motion/motion.spec.ts"],
  playgrounds: ["playgrounds", "tests/playgrounds/playgrounds.spec.ts"],
  parity: ["parity", "sodium/tests/parity/parity.spec.ts"],
} as const

const testList = "tests/results/browser-tests.txt"

export function browserTests({ checks, components, mcpSiteOnly }: CheckPlan) {
  return (["parity", "smoke", "motion", "playgrounds"] as const)
    .filter((id) => checks.includes(id))
    .flatMap((id) => {
      const spec = `[${specs[id][0]}] › ${specs[id][1]}`
      if (id === "smoke") return [mcpSiteOnly ? `${spec} › site` : spec]
      if (!components) return [spec]
      const shared = id === "parity" ? [] : [`${spec} › shared`]
      return [...shared, ...components.map((name) => `${spec} › ${name}`)]
    })
}

type Listed = {
  file: string
  title: string
  suites?: Listed[]
  specs?: { title: string; tests: { projectName: string }[] }[]
}
export type Shard = { index: number; count: number }

export function parseShard(value: string) {
  const [index, count] = value.split("/").map(Number)
  if (!/^\d+\/\d+$/.test(value) || index < 1 || index > count)
    throw new Error(`Invalid shard "${value}". Use --shard i/n with 1 <= i <= n.`)
  return { index, count }
}

export function shardTests(files: Listed[], { index, count }: Shard) {
  const projects = new Map<string, string[]>()
  const walk = (suite: Listed, titles: string[]) => {
    for (const spec of suite.specs ?? [])
      for (const { projectName } of spec.tests) {
        if (!projects.has(projectName)) projects.set(projectName, [])
        projects.get(projectName)!.push([`[${projectName}]`, suite.file, ...titles, spec.title].join(" › "))
      }
    for (const child of suite.suites ?? []) walk(child, [...titles, child.title])
  }
  for (const file of files) walk(file, [])
  let offset = 0
  return [...projects.values()].flatMap((tests) => {
    const kept = tests.filter((_, position) => (offset + position) % count === index - 1)
    offset += tests.length
    return kept
  })
}

function writeList(path: string, tests: string[]) {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, tests.join("\n") + "\n")
  return path
}

export async function runChecks(plan: CheckPlan, stages: Stage[], shard?: Shard) {
  const selected = (id: CheckId) => plan.checks.includes(id)
  const runs: Promise<boolean>[] = []
  if (stages.includes("static")) {
    for (const id of ["format", "runner", "site", "mcp"] as const) if (selected(id)) runs.push(sh(tasks[id]))
    if (selected("registry") || selected("install")) {
      const env = { SODIUM_REGISTRY_DIR: "dist" }
      const distribution = sh({ name: "Production registry", command: "pnpm build", cwd: "sodium" })
      if (selected("registry")) runs.push(distribution.then((ok) => ok && sh({ ...tasks.registry, env })))
      if (selected("install") && plan.components?.length !== 0)
        runs.push(distribution.then((ok) => ok && sh({ ...tasks.install, env }, plan.components)))
    }
  }
  if (stages.includes("browser")) {
    let tests = browserTests(plan)
    if (shard && tests.length) {
      const listing = execFileSync(
        "pnpm",
        ["exec", "playwright", "test", "--list", "--reporter=json", "--test-list", writeList(testList, tests)],
        { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
      )
      tests = shardTests((JSON.parse(listing) as { suites: Listed[] }).suites, shard)
      console.log(`Shard ${shard.index}/${shard.count}: ${tests.length} browser tests`)
    }
    const builds = [
      ...(selected("build") ? [sh(tasks.build)] : []),
      ...(selected("mcpBuild") ? [sh(tasks.mcpBuild)] : []),
      ...(tests.length && selected("parity") ? [sh(tasks.parity)] : []),
    ]
    runs.push(
      Promise.all(builds).then(async (built) => {
        if (!built.every(Boolean)) return false
        if (!tests.length) return true
        const args = ["exec", "playwright", "test", "--test-list", writeList(testList, tests), "--pass-with-no-tests"]
        const child = spawn("pnpm", args, { stdio: "inherit" })
        return new Promise<boolean>((resolve) => child.on("close", (code) => resolve(code === 0)))
      }),
    )
  }
  return (await Promise.all(runs)).every(Boolean)
}

const usage = "Usage: pnpm check [--full | --changed [base]] [--static | --browser] [--shard i/n]"

if (import.meta.main) {
  try {
    const args = process.argv.slice(2)
    const take = (flag: string) => {
      const at = args.indexOf(flag)
      return at < 0 ? undefined : args.splice(at, 2)[1]
    }
    const shardArg = take("--shard")
    const shard = shardArg === undefined ? undefined : parseShard(shardArg)
    const stages = (["static", "browser"] as const).filter((stage) => args.includes("--" + stage))
    const [mode, base, ...extra] = args.filter((arg) => arg !== "--static" && arg !== "--browser")
    if (
      (mode && mode !== "--full" && mode !== "--changed") ||
      (mode === "--full" && base !== undefined) ||
      extra.length
    )
      throw new Error(usage)
    process.chdir(fileURLToPath(new URL("..", import.meta.url)))
    let plan = fullPlan
    if (mode === "--changed") plan = planSince(base ?? "HEAD")
    if (mode === undefined) {
      try {
        plan = planSince("refs/remotes/origin/main")
      } catch (error) {
        console.warn(
          `Could not compare with origin/main. Running all checks. ${error instanceof Error ? error.message : String(error)}`,
        )
      }
    }
    const start = performance.now()
    if (!(await runChecks(plan, stages.length ? stages : ["static", "browser"], shard)))
      throw new Error("Checks failed")
    console.log(`Checks passed (${((performance.now() - start) / 1000).toFixed(1)}s)`)
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
  }
}
