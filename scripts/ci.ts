import { execFileSync, spawnSync } from "node:child_process"
import { appendFileSync } from "node:fs"
import { hasBrowserTests, listBrowserTests, shardCount, splitTests, writeTests } from "./browser-tests.ts"
import { browserOutputs, type CheckPlan, fullPlan, planSince, runTasks, taskNames } from "./checks.ts"

export function verifiedBase(candidates: string[], base?: string, cwd = process.cwd()) {
  const ancestor = (from: string, to: string) =>
    /^[a-f0-9]{40}$/.test(from) &&
    spawnSync("git", ["merge-base", "--is-ancestor", from, to], { cwd, stdio: "ignore" }).status === 0
  if (base && !ancestor(base, "HEAD")) return undefined
  return candidates.find((sha) => ancestor(sha, "HEAD") && (!base || ancestor(base, sha))) ?? base
}

const output = (name: string, value: unknown) => {
  const line = `${name}=${JSON.stringify(value)}\n`
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, line)
  else console.log(line.trim())
}

function prepare(plan: CheckPlan, force: boolean) {
  const cases = hasBrowserTests(plan) ? listBrowserTests(plan) : []
  const count = shardCount(cases)
  const summary = `${cases.length} browser tests, ${count} ${count === 1 ? "shard" : "shards"}`
  console.log(summary)
  if (process.env.GITHUB_STEP_SUMMARY) {
    const checks = plan.checks.join(", ") || "No changes since the last successful check"
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### ${summary}\n\n${checks}\n`)
  }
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
  if (process.argv[2] === "--static") {
    const plan = JSON.parse(process.env.CHECK_PLAN!) as CheckPlan
    runTasks(taskNames(plan, ["static"]), { plan }, force)
  } else {
    const candidates = process.env.GREEN_COMMITS?.split(/\s+/) ?? []
    const base = force ? undefined : verifiedBase(candidates, process.env.PR_BASE)
    if (!base) console.log("Using the full suite")
    prepare(base ? planSince(base) : fullPlan, force)
  }
}
