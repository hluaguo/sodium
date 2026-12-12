import { execFileSync, spawn, type ChildProcess } from "node:child_process"
import { closeSync, existsSync, mkdtempSync, openSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { performance } from "node:perf_hooks"

import { components as catalog } from "../sodium/registry/registry.ts"
import { blockLayouts, screenshotPath } from "../tests/playgrounds/layouts.ts"
import { browserInputs, browserPasses, buildDigest, type BrowserSuite } from "./browser-cache.ts"
import { affectedComponents } from "./component-checks.ts"

const elapsed = (start: number) => `${((performance.now() - start) / 1000).toFixed(1)}s`

type Check = { name: string; command: string; cwd?: string; args?: string[]; passed?: () => void }

export async function checks(...tasks: Check[]) {
  const dir = mkdtempSync(join(tmpdir(), "sodium-check-"))
  const running = new Set<ChildProcess>()
  let cancelled = false
  const terminate = () => {
    cancelled = true
    for (const child of running) {
      if (!child.pid) continue
      try {
        process.kill(-child.pid, "SIGTERM")
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ESRCH") throw error
      }
    }
  }
  const abort = () => terminate()
  process.once("SIGINT", abort)
  process.once("SIGTERM", abort)
  const jobs = tasks.map(({ name, command, cwd, args = [], passed }) =>
    new Promise<void>((resolve, reject) => {
      const start = performance.now()
      const log = join(dir, name.toLowerCase().replaceAll(" ", "-") + ".log")
      const fd = openSync(log, "w")
      console.log(`→ ${name}`)
      const child = spawn("sh", ["-c", command, "sodium-check", ...args], {
        cwd,
        detached: true,
        stdio: ["ignore", fd, fd],
      })
      closeSync(fd)
      running.add(child)
      child.on("error", reject)
      child.on("close", (code, signal) => {
        running.delete(child)
        if (code === 0 && !cancelled) {
          console.log(`✓ ${name} (${elapsed(start)})`)
          resolve()
        } else {
          if (cancelled) {
            console.log(`– ${name} cancelled (${elapsed(start)})`)
          } else {
            console.error(`✗ ${name} (${elapsed(start)}; ${signal ?? code})`)
            console.error(readFileSync(log, "utf8").split("\n").slice(-40).join("\n"))
          }
          reject(new Error(`${name} failed`))
        }
      })
    }).then(passed),
  )
  try {
    await Promise.all(jobs)
    if (cancelled) throw new Error("Checks interrupted")
    rmSync(dir, { recursive: true, force: true })
  } catch (error) {
    terminate()
    await Promise.allSettled(jobs)
    console.error(`Full check logs: ${dir}`)
    throw error
  } finally {
    process.removeListener("SIGINT", abort)
    process.removeListener("SIGTERM", abort)
  }
}

const tasks = {
  format: {
    name: "Format",
    command: "pnpm format:check && pnpm --dir sodium format:check && pnpm --dir sodium-mcp format:check",
  },
  runner: { name: "CI tests", command: "node --test tests/*.test.ts" },
  site: { name: "Site lint", command: "pnpm lint" },
  registry: { name: "Registry lint and tests", command: "pnpm lint && pnpm test:registry", cwd: "sodium" },
  mcp: { name: "MCP checks and build", command: "pnpm lint && pnpm test && pnpm build", cwd: "sodium-mcp" },
  build: { name: "Site build", command: "pnpm build" },
  install: { name: "Consumer installations", command: 'node tests/install.ts "$@"', cwd: "sodium" },
  parity: { name: "React and Solid parity", command: 'node tests/parity/run.ts "$@"', cwd: "sodium" },
  smoke: { name: "MCP integration", command: "node tests/mcp/smoke.ts" },
  motion: { name: "Motion browser tests", command: 'unset SODIUM_TEST_URL; node tests/motion/run.ts "$@"' },
  playgrounds: { name: "Playground browser tests", command: 'node tests/playgrounds/run.ts "$@"' },
} satisfies Record<string, Check>

type CheckId = keyof typeof tasks
const staticChecks: CheckId[] = ["format", "runner", "site", "registry", "mcp"]
const browserSuites = ["motion", "playgrounds"] as const
const fullSuite: CheckId[] = [...staticChecks, "install", "build", "parity", "smoke", ...browserSuites]

type CheckPlan = { checks: CheckId[]; deploySite: boolean; components?: string[] }
export const fullPlan: CheckPlan = { checks: fullSuite, deploySite: true }

export function affectedPlan(files: string[]): CheckPlan {
  const registryPaths: string[] = []
  let allPreviews = false
  const selected = new Set<CheckId>()
  let deploySite = false
  for (const file of files) {
    selected.add("format")
    if (
      [
        "README.md",
        "AGENTS.md",
        "sodium/AGENTS.md",
        "sodium-mcp/AGENTS.md",
        "sodium/README.md",
        "sodium/DESIGN.md",
      ].includes(file) ||
      /^docs\/.*\.(md|gif|png|webp)$/.test(file) ||
      /^sodium-mcp\/skills\/.*\.md$/.test(file)
    )
      continue
    if (file === "sodium-mcp/README.md") {
      selected.add("build")
      deploySite = true
    } else if (/^sodium-mcp\/(src|tests)\//.test(file)) {
      selected.add("mcp")
      selected.add("site")
      selected.add("build")
      selected.add("smoke")
    } else if (file.startsWith("tests/motion/") || file.startsWith("tests/playgrounds/")) {
      selected.add("site")
      selected.add("build")
      allPreviews = true
      selected.add(file.startsWith("tests/motion/") ? "motion" : "playgrounds")
    } else if (/^sodium\/(tests|bench)\//.test(file)) {
      selected.add("registry")
      if (file.startsWith("sodium/tests/parity/")) selected.add("parity")
      if (file === "sodium/tests/install.ts") selected.add("install")
    } else if (
      file.startsWith("site/") ||
      file.startsWith("public/") ||
      file === "index.html" ||
      file.startsWith("sodium/registry/")
    ) {
      if (file.startsWith("sodium/registry/")) {
        selected.add("registry")
        selected.add("install")
        selected.add("parity")
        registryPaths.push(file.slice("sodium/registry/".length))
      } else allPreviews = true
      for (const id of ["site", "mcp", "build", "smoke", "motion", "playgrounds"] as const) selected.add(id)
      deploySite = true
    } else {
      return fullPlan
    }
  }
  const components = registryPaths.length && !allPreviews ? affectedComponents(registryPaths) : undefined
  return { checks: fullSuite.filter((id) => selected.has(id)), deploySite, ...(components && { components }) }
}

export function changedFiles(base: string, cwd: string, commit?: string) {
  const git = (...args: string[]) => execFileSync("git", args, { cwd, encoding: "utf8", maxBuffer: 32 * 1024 * 1024 })
  const ref = git("rev-parse", "--verify", "--end-of-options", `${base}^{commit}`).trim()
  const ancestor = git("merge-base", ref, commit ?? "HEAD").trim()
  const tracked = git("diff", "--name-only", "--no-renames", "-z", ancestor, ...(commit ? [commit] : []), "--")
  const untracked = commit ? "" : git("ls-files", "--others", "--exclude-standard", "-z")
  return (tracked + untracked).split("\0").filter(Boolean)
}

export function planSince(base: string, commit?: string) {
  const files = changedFiles(base, process.cwd(), commit)
  const plan = affectedPlan(files)
  console.log(`${files.length} changed path(s) since ${base}. Checks: ${plan.checks.join(", ") || "none"}`)
  if (plan.components) console.log(`Affected previews (${plan.components.length}): ${plan.components.join(", ")}`)
  return plan
}

function cacheInputs() {
  try {
    return browserInputs((file) => affectedPlan([file]).checks)
  } catch (error) {
    console.warn("Browser cache unavailable. Running fresh tests.", error)
    return undefined
  }
}

function browserJob(
  suite: BrowserSuite,
  inputs: ReturnType<typeof browserInputs>,
  build: string,
  selected: string[] | undefined,
  fresh: boolean,
): Check | undefined {
  const cache = browserPasses(suite, inputs[suite], build, fresh)
  const passed = new Set(cache.names)
  const items = catalog.filter((item) => !selected || selected.includes(item.name))
  for (const { name, block } of items) {
    if (
      suite === "playgrounds" &&
      block &&
      passed.has(name) &&
      !blockLayouts(name).every(([width, theme]) => existsSync(screenshotPath(name, width, theme)))
    )
      passed.delete(name)
  }
  const missing = items.map((item) => item.name).filter((name) => !passed.has(name))
  console.log(
    `  ${tasks[suite].name}: ${items.length - missing.length}/${items.length} component selections cached; shared checks ${cache.shared ? "cached" : "due"}`,
  )
  if (!missing.length && cache.shared) return undefined
  const save = (names: string[], shared: boolean) => {
    try {
      cache.save(names, shared)
    } catch (error) {
      console.warn("Could not save browser passes.", error)
    }
  }
  save([...passed], cache.shared)
  const args = !missing.length ? ["--shared-only"] : [...(cache.shared ? ["--components-only"] : []), ...missing]
  return {
    ...tasks[suite],
    args,
    passed: () => {
      const current = cacheInputs()
      if (current && JSON.stringify(current[suite]) === JSON.stringify(inputs[suite]) && buildDigest() === build)
        save([...passed, ...missing], true)
    },
  }
}

export async function runChecks({ checks: selected, components }: CheckPlan, fresh = false) {
  const initial = staticChecks.filter((id) => selected.includes(id))
  if (initial.length) await checks(...initial.map((id) => tasks[id]))
  if (selected.includes("install")) await checks({ ...tasks.install, args: components })
  const suites = browserSuites.filter((id) => selected.includes(id))
  const beforeBuild = suites.length && selected.includes("build") ? cacheInputs() : undefined
  if (selected.includes("build")) await checks(tasks.build)
  if (selected.includes("parity")) await checks({ ...tasks.parity, args: components })
  if (selected.includes("smoke")) await checks(tasks.smoke)
  if (!suites.length) return

  const inputs = beforeBuild && cacheInputs()
  const build = inputs && JSON.stringify(inputs) === JSON.stringify(beforeBuild) ? buildDigest() : undefined
  const jobs: Check[] = []
  for (const id of suites) {
    const job = inputs && build ? browserJob(id, inputs, build, components, fresh) : { ...tasks[id], args: components }
    if (job) jobs.push(job)
  }
  if (jobs.length) await checks(...jobs)
}
