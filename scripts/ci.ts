import { execFileSync, spawnSync } from "node:child_process"
import { appendFileSync } from "node:fs"
import { changeSet, formatWorkspaces, isFormatPath } from "./changes.ts"
import type { CheckPlan } from "./checks.ts"

export function verifiedBase(candidates: string[], base?: string, cwd = process.cwd()) {
  const ancestor = (from: string, to: string) =>
    /^[a-f0-9]{40}$/.test(from) &&
    spawnSync("git", ["merge-base", "--is-ancestor", from, to], { cwd, stdio: "ignore" }).status === 0
  if (base && !ancestor(base, "HEAD")) return undefined
  return candidates.find((sha) => ancestor(sha, "HEAD") && (!base || ancestor(base, sha))) ?? base
}

export function setupMode(base?: string, cwd = process.cwd()) {
  if (!base) return "workspace"
  const { files } = changeSet(base, cwd)
  if (!files.length) return "skip"
  return files.every(isFormatPath) ? "format" : "workspace"
}

const output = (name: string, value: unknown) => {
  const line = `${name}=${typeof value === "string" ? value : JSON.stringify(value)}\n`
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, line)
  else console.log(line.trim())
}

function summary(checks: string[], tests: number, count: number) {
  const title = `${tests} browser tests, ${count} ${count === 1 ? "shard" : "shards"}`
  const selected = checks.join(", ") || "No changes since the last successful check"
  console.log(title, selected)
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### ${title}\n\n${selected}\n`)
}

async function prepare(base: string | undefined, force: boolean) {
  const { browserOutputs, fullPlan, planSince, runTasks, taskNames } = await import("./checks.ts")
  const { hasBrowserTests, listBrowserTests, shardCount, splitTests, writeTests } = await import("./browser-tests.ts")
  const plan = base ? planSince(base) : fullPlan
  const cases = hasBrowserTests(plan) ? listBrowserTests(plan) : []
  const count = shardCount(cases)
  summary(plan.checks, cases.length, count)
  if (count < 2) {
    runTasks(taskNames(plan, ["static", "browser"]), { plan, tests: cases.map((item) => item.title) }, force)
    output("shards", [])
    return
  }

  const shards = splitTests(cases, count)
  const lists = shards.map((tests, i) => writeTests(i + 1, tests))
  const builds = taskNames(plan, ["browser"]).filter((task) => task !== "//#test:browser")
  runTasks(builds, { plan }, force)
  const outputs = browserOutputs(plan).map(({ output }) => output)
  execFileSync("tar", ["--zstd", "-cf", "tests/results/browser.tar.zst", ...lists, ...outputs])
  output("plan", plan)
  output(
    "shards",
    shards.map((_, i) => i + 1),
  )
}

if (import.meta.main) {
  const force = process.env.GITHUB_EVENT_NAME === "workflow_dispatch"
  if (process.argv[2] === "--deploy") {
    const { runTasks, taskNames } = await import("./checks.ts")
    const plan: CheckPlan = { checks: ["build"] }
    runTasks(taskNames(plan, ["browser"]), { plan }, force)
  } else if (process.argv[2] === "--static") {
    const { runTasks, taskNames } = await import("./checks.ts")
    const plan = JSON.parse(process.env.CHECK_PLAN!) as CheckPlan
    runTasks(taskNames(plan, ["static"]), { plan }, force)
  } else {
    const candidates = process.env.GREEN_COMMITS?.split(/\s+/) ?? []
    const base = force ? undefined : verifiedBase(candidates, process.env.PR_BASE)
    const mode = setupMode(base)
    if (process.argv[2] === "--setup") {
      console.log(`Setup: ${mode}. Baseline: ${base ?? "full suite"}`)
      output("mode", mode)
    } else if (mode === "workspace") {
      await prepare(base, force)
    } else {
      summary(mode === "format" ? ["format"] : [], 0, 0)
      if (mode === "format") {
        for (const cwd of formatWorkspaces)
          execFileSync(process.execPath, ["--run", "format:check"], { cwd, stdio: "inherit" })
      }
      output("shards", [])
    }
  }
}
