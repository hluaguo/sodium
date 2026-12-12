import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { generateThemes } from "../sodium/scripts/generate-themes.ts"
import {
  buildDigest,
  buildInputs,
  packageInputs,
  registryCache,
  siteBuildCache,
  sourceSnapshot,
  type Sources,
} from "./build-cache.ts"
import { runJobs, type CacheStats, type Check } from "./check-runner.ts"
import { components as catalog } from "../sodium/registry/registry.ts"
import { findChrome } from "../sodium-mcp/src/browser/launch.ts"
import { browserInputs, componentPasses, smokeCache, smokeInputs, type BrowserSuite } from "./browser-cache.ts"
import { affectedComponents, registryChanges, sitePreviewFiles } from "./component-checks.ts"
import { entryName, isKeyed } from "../sodium/scripts/definition-inputs.ts"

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
  build: { name: "Site build", command: "pnpm build:site" },
  install: { name: "Consumer installations", command: 'node tests/install.ts "$@"', cwd: "sodium" },
  parity: { name: "React and Solid parity", command: 'node tests/parity/run.ts --failures-only "$@"', cwd: "sodium" },
  smoke: { name: "MCP integration", command: 'pnpm exec playwright test --project mcp "$@"' },
  motion: { name: "Motion browser tests", command: 'node tests/motion/run.ts "$@"' },
  playgrounds: { name: "Playground browser tests", command: 'node tests/playgrounds/run.ts --no-screenshots "$@"' },
} satisfies Record<string, Check>

type CheckId = keyof typeof tasks
const staticChecks: CheckId[] = ["format", "runner", "site", "registry", "mcp"]
const browserSuites = ["motion", "playgrounds"] as const
const fullSuite: CheckId[] = [...staticChecks, "mcpBuild", "install", "build", "parity", "smoke", ...browserSuites]

type CheckPlan = { checks: CheckId[]; components?: string[]; mcpSiteOnly?: boolean }
export const fullPlan: CheckPlan = { checks: fullSuite }

const docsOnly = new Set([
  ".gitignore",
  "README.md",
  "AGENTS.md",
  "sodium/AGENTS.md",
  "sodium-mcp/AGENTS.md",
  "sodium/README.md",
  "sodium/DESIGN.md",
])
const checkScripts = /^scripts\/(checks|check-runner|build-cache|browser-cache|component-checks)\.ts$/
const previewScripts = new Set(["scripts/prerender.ts", "scripts/highlight-cache.ts", "tests/component-selection.ts"])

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
    } else if (
      ["tests/mcp/smoke.spec.ts", "playwright.config.ts"].includes(file) ||
      /^sodium-mcp\/(src|tests)\//.test(file)
    ) {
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

type JobId = CheckId | "distribution"
const prerequisites: Partial<Record<JobId, JobId[]>> = {
  registry: ["distribution"],
  install: ["distribution"],
  build: ["distribution"],
  smoke: ["build", "mcpBuild", "mcp"],
  motion: ["build"],
  playgrounds: ["build"],
}

export function checkGraph(selected: CheckId[]) {
  const ids: JobId[] = [...selected]
  if (selected.some((id) => prerequisites[id]?.includes("distribution"))) ids.unshift("distribution")
  return ids.map((id) => ({ id, needs: (prerequisites[id] ?? []).filter((dep) => ids.includes(dep)) }))
}

function tryCache<T>(read: () => T) {
  try {
    return read()
  } catch (error) {
    console.warn("Check cache unavailable", error)
    return undefined
  }
}

function inputs(selected: CheckId[]) {
  const source = sourceSnapshot()
  const pkg = selected.includes("registry") || selected.includes("install") ? packageInputs(source) : undefined
  const browser = selected.some((id) => id === "parity" || id === "playgrounds" || id === "motion")
    ? tryCache(() => browserInputs(source, (file) => affectedPlan([file]).checks))
    : undefined
  return {
    source,
    registry: pkg?.registry,
    build: selected.includes("build") ? buildInputs(source) : undefined,
    suites: { ...browser, install: pkg?.install },
  }
}

type Inputs = ReturnType<typeof inputs>

export type Shard = { index: number; count: number }

export function parseShard(value = "") {
  const [index, count] = value.split("/").map(Number)
  if (!/^\d+\/\d+$/.test(value) || index < 1 || index > count)
    throw new Error(`Invalid shard "${value}". Use --shard i/n with 1 <= i <= n.`)
  return { index, count }
}

const firstShard: CheckId[] = ["format", "runner", "site", "registry", "mcp"]
const lastShard: CheckId[] = ["mcpBuild", "smoke"]

export function shardChecks(selected: CheckId[], { index, count }: Shard) {
  const kept = new Set(
    selected.filter((id) =>
      firstShard.includes(id) ? index === 1 : lastShard.includes(id) ? index === count : id !== "build",
    ),
  )
  const buildUsers = ["smoke", "motion", "playgrounds"].some((id) => kept.has(id as CheckId))
  if (selected.includes("build") && (buildUsers || index === 1)) kept.add("build")
  return fullSuite.filter((id) => kept.has(id))
}

export function shardNames(selected: string[] | undefined, { index, count }: Shard) {
  return catalog
    .map((item) => item.name)
    .filter((name) => !selected || selected.includes(name))
    .filter((_, position) => position % count === index - 1)
}

function uncachedJob(suite: BrowserSuite | "install", components: string[] | undefined, ownsShared: boolean) {
  const componentsOnly = suite === "parity" || suite === "install"
  if (!components) return { ...tasks[suite] }
  if (!components.length)
    return componentsOnly || !ownsShared ? undefined : { ...tasks[suite], args: ["--shared-only"] }
  return { ...tasks[suite], args: [...(componentsOnly || ownsShared ? [] : ["--components-only"]), ...components] }
}
type Save = (current: Inputs, output: () => string) => void

function componentJob(
  suite: BrowserSuite | "install",
  before: Inputs,
  build: string,
  selected: string[] | undefined,
  fresh: boolean,
  ownsShared: boolean,
  stats: CacheStats,
  saves: Save[],
): Check | undefined {
  const snapshot = before.suites[suite]
  if (!snapshot) return uncachedJob(suite, selected, ownsShared)
  const cache = componentPasses(suite, snapshot, build, fresh)
  const passed = new Set(cache.names)
  const items = catalog.filter((item) => !selected || selected.includes(item.name))
  const missing = items.map((item) => item.name).filter((name) => !passed.has(name))
  const hits = items.length - missing.length
  stats[suite] = { hits, total: items.length }
  const componentsOnly = suite === "parity" || suite === "install"
  const shared = componentsOnly || cache.shared || !ownsShared
  console.log(`  ${tasks[suite].name}: ${hits}/${items.length} cached${shared ? "" : ", shared checks due"}`)
  if (!missing.length && shared) return undefined
  tryCache(() => cache.start())
  const args = componentsOnly
    ? missing
    : !missing.length
      ? ["--shared-only"]
      : [...(shared ? ["--components-only"] : []), ...missing]
  return {
    ...tasks[suite],
    args,
    passed: () => {
      saves.push((current, output) => {
        if (
          JSON.stringify(current.suites[suite]) === JSON.stringify(snapshot) &&
          (componentsOnly || output() === build)
        )
          cache.save([...passed, ...missing], componentsOnly || ownsShared || cache.shared)
      })
    },
  }
}

function smokeJob(
  source: Sources | undefined,
  build: string,
  fresh: boolean,
  siteOnly: boolean,
  stats: CacheStats,
  saves: Save[],
): Check | undefined {
  const cache = source && tryCache(() => smokeCache(smokeInputs(source, build), fresh, undefined, siteOnly))
  const site = ["--grep", "mcp › site"]
  if (!cache) return { ...tasks.smoke, args: siteOnly ? site : [] }
  const { run, total } = cache
  stats.smoke = { hits: run === "all" ? 0 : run === "site" ? total - 1 : total, total }
  if (run === "none") {
    console.log(`  MCP integration: ${siteOnly ? "site" : "fixtures and site"} cached`)
    return undefined
  }
  tryCache(() => cache.start())
  return {
    ...tasks.smoke,
    args: run === "site" ? site : [],
    passed: () => {
      saves.push((current, output) => cache.save(smokeInputs(current.source, output())))
    },
  }
}

export async function runChecks(plan: CheckPlan, fresh = false, shard?: Shard) {
  const { mcpSiteOnly } = plan
  const selected = shard ? shardChecks(plan.checks, shard) : plan.checks
  const components = shard ? shardNames(plan.components, shard) : plan.components
  const ownsShared = !shard || shard.index === 1
  if (shard) console.log(`Shard ${shard.index}/${shard.count}: ${selected.join(", ") || "nothing to run"}`)
  if (selected.some((id) => id === "parity" || id === "motion" || id === "playgrounds" || id === "smoke"))
    process.env.CHROME_PATH ??= findChrome()
  const graph = checkGraph(selected)
  const distribution = graph.some(({ id }) => id === "distribution")
  if (distribution) await generateThemes()
  const stats: CacheStats = {}
  const saves: Save[] = []
  const before = distribution || selected.includes("parity") ? tryCache(() => inputs(selected)) : undefined
  let siteDigest: string | undefined
  const output = () => (siteDigest ??= buildDigest())
  const prepared = new Map<JobId, Check | undefined>()
  if (selected.includes("build")) {
    const key = before?.build
    const cache = key ? tryCache(() => siteBuildCache(key, fresh)) : undefined
    siteDigest = cache?.output
    stats.build = { hits: Number(!!siteDigest), total: 1 }
    if (siteDigest) console.log("  Site build: verified cached dist")
    prepared.set(
      "build",
      siteDigest
        ? undefined
        : {
            ...tasks.build,
            passed: () => {
              if (!cache) return
              const built = output()
              saves.push((current, verify) => {
                if (current.build && built === verify()) cache.save(current.build, built)
              })
            },
          },
    )
  }
  if (selected.includes("registry")) {
    const cache = before?.registry ? registryCache(before.registry, fresh) : undefined
    stats.registry = { hits: Number(cache?.hit ?? false), total: 1 }
    if (cache?.hit) {
      console.log("  Registry lint and tests: cached")
      prepared.set("registry", undefined)
    } else {
      if (cache) tryCache(() => cache.start())
      prepared.set("registry", {
        ...tasks.registry,
        passed: () => {
          if (cache)
            saves.push((current) => {
              if (current.registry) cache.save(current.registry)
            })
        },
      })
    }
  }
  if (selected.includes("install"))
    prepared.set(
      "install",
      before
        ? componentJob("install", before, "install", components, fresh, ownsShared, stats, saves)
        : uncachedJob("install", components, ownsShared),
    )
  if (distribution) {
    const buildSite = !!prepared.get("build")
    const compile = !siteDigest && (buildSite || prepared.get("registry") || prepared.get("install"))
    prepared.set(
      "distribution",
      compile
        ? {
            name: "Production registry",
            command: buildSite
              ? "node sodium/scripts/build-registry.ts --production --out public"
              : "pnpm --dir sodium build",
          }
        : undefined,
    )
    const dir = siteDigest ? "../dist" : buildSite ? "../public" : "dist"
    for (const id of ["registry", "install"] as const) {
      const task = prepared.get(id)
      if (task) prepared.set(id, { ...task, command: `export SODIUM_REGISTRY_DIR=${dir}; ${task.command}` })
    }
  }
  const prepare = (id: JobId): Check | undefined => {
    if (id === "distribution" || id === "build" || id === "registry" || id === "install") return prepared.get(id)
    if (id === "smoke") return smokeJob(before?.source, output(), fresh, !!mcpSiteOnly && !fresh, stats, saves)
    if (id !== "motion" && id !== "playgrounds" && id !== "parity") return tasks[id]
    if (!before) return uncachedJob(id, components, ownsShared)
    return componentJob(id, before, id === "parity" ? "parity" : output(), components, fresh, ownsShared, stats, saves)
  }
  try {
    await runJobs(
      graph.map((job) => ({ ...job, prepare: () => prepare(job.id) })),
      stats,
    )
  } finally {
    if (saves.length) {
      const current = tryCache(() => inputs(selected))
      let verified: string | undefined
      const verify = () => (verified ??= buildDigest())
      if (current) for (const save of saves) tryCache(() => save(current, verify))
    }
  }
}

if (import.meta.main) {
  try {
    const args = process.argv.slice(2)
    const shardAt = args.indexOf("--shard")
    const shard = shardAt < 0 ? undefined : parseShard(args.splice(shardAt, 2)[1])
    const [mode, base, ...extra] = args
    if (
      (mode && mode !== "--full" && mode !== "--changed") ||
      (mode === "--full" && base !== undefined) ||
      extra.length
    )
      throw new Error("Usage: pnpm check [--full | --changed [base]] [--shard i/n]")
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
    if (plan.checks.length) {
      const start = performance.now()
      await runChecks(plan, mode === "--full", shard)
      console.log(`Checks passed (${((performance.now() - start) / 1000).toFixed(1)}s)`)
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
  }
}
