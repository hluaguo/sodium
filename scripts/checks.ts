import { execFileSync, spawnSync } from "node:child_process"
import { createHash } from "node:crypto"
import { readFileSync, statSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { findChrome } from "../sodium-mcp/src/browser/launch.ts"
import { hasBrowserTests, parseShard, type BrowserSelection } from "./browser-tests.ts"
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

export type CheckPlan = { checks: CheckId[]; components?: string[]; mcpSiteOnly?: boolean }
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
      if (file.endsWith(".spec.ts") && !file.startsWith("sodium/tests/parity/")) return fullPlan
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

const browserBuilds = [
  { check: "build", task: "//#build:site", output: "dist" },
  { check: "mcpBuild", task: "sodium-mcp#build", output: "sodium-mcp/dist" },
  { check: "parity", task: "sodium#parity:build", output: "sodium/tests/parity/dist" },
] as const

export function browserOutputs(plan: CheckPlan) {
  return browserBuilds.filter(({ check }) => plan.checks.includes(check))
}

export function taskNames(plan: CheckPlan, stages: Stage[]) {
  const selected = (id: CheckId) => plan.checks.includes(id)
  const tasks = new Set<string>()
  if (stages.includes("static")) {
    if (selected("format")) tasks.add("//#format:check").add("sodium#format:check").add("sodium-mcp#format:check")
    if (selected("runner")) tasks.add("//#test:runner")
    if (selected("site")) tasks.add("//#lint")
    if (selected("mcp")) tasks.add("sodium-mcp#lint").add("sodium-mcp#test")
    if (selected("registry")) tasks.add("//#build:registry").add("sodium#lint").add("sodium#test:registry:built")
    if (selected("install") && plan.components?.length !== 0)
      tasks.add("//#build:registry").add("sodium#test:install:built")
  }
  if (stages.includes("browser")) {
    if (selected("build")) tasks.add("//#build:registry")
    for (const build of browserOutputs(plan)) tasks.add(build.task)
    if (hasBrowserTests(plan)) tasks.add("//#test:browser")
  }
  return [...tasks]
}

export function runTasks(tasks: string[], selection: BrowserSelection, force = false) {
  if (!tasks.length) return
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    SODIUM_RUNTIME: `${process.platform}-${process.arch}-${process.version}`,
    SODIUM_REGISTRY_DIR: "../public",
    SODIUM_COMPONENTS: JSON.stringify(selection.plan.components),
    SODIUM_BROWSER_PLAN: JSON.stringify(selection),
    TURBO_TELEMETRY_DISABLED: "1",
  }
  if (tasks.includes("//#build:site")) {
    const history = execFileSync(
      "git",
      ["log", "--no-merges", "--format=%H", "--", "site", "skills", "registry", "sodium/registry"],
      { maxBuffer: 64 * 1024 * 1024 },
    )
    env.SODIUM_SITE_HISTORY = createHash("sha256").update(history).digest("hex")
  }
  if (tasks.includes("//#test:browser")) {
    const chrome = findChrome()
    env.SODIUM_CHROME =
      process.platform === "linux"
        ? execFileSync(chrome, ["--version"], { encoding: "utf8" }).trim()
        : String(statSync(chrome).mtimeMs)
  }
  const args = ["run", ...tasks, "--only", "--continue=dependencies-successful", "--output-logs=errors-only"]
  if (force || process.env.SODIUM_SCREENSHOTS === "1") args.push("--force")
  const result = spawnSync("turbo", args, { env, stdio: "inherit" })
  if (result.error) throw result.error
  if (result.status !== 0) throw new Error("Checks failed")
}

const usage = "Usage: pnpm check [--full | --changed [base]] [--static | --browser] [--shard i/n] [--force]"

if (import.meta.main) {
  try {
    const args = process.argv.slice(2)
    const at = args.indexOf("--shard")
    const shard = at < 0 ? undefined : parseShard(args.splice(at, 2)[1] ?? "")
    const stages = (["static", "browser"] as const).filter((stage) => args.includes("--" + stage))
    const force = args.includes("--force")
    const [mode, base, ...extra] = args.filter((arg) => !["--static", "--browser", "--force"].includes(arg))
    if (
      (mode && mode !== "--full" && mode !== "--changed") ||
      (mode !== "--changed" && base !== undefined) ||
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
    runTasks(taskNames(plan, stages.length ? stages : ["static", "browser"]), { plan, shard }, force)
    console.log(`Checks passed (${((performance.now() - start) / 1000).toFixed(1)}s)`)
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
  }
}
