import { execFileSync, spawnSync } from "node:child_process"
import { once } from "node:events"
import { mkdirSync, writeFileSync } from "node:fs"
import { createServer } from "node:net"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { components } from "../sodium/registry/registry.ts"
import type { CheckPlan } from "./checks.ts"

export type Shard = { index: number; count: number }
export type BrowserSelection = { plan: CheckPlan; shard?: Shard; tests?: string[] }

export function parseShard(value: string): Shard {
  const [index, count] = value.split("/").map(Number)
  if (!/^\d+\/\d+$/.test(value) || !Number.isSafeInteger(count) || index < 1 || index > count)
    throw new Error(`Invalid shard "${value}". Use --shard i/n with 1 <= i <= n.`)
  return { index, count }
}

type Suite = {
  title: string
  file: string
  suites?: Suite[]
  specs?: { title: string; tests: { projectName: string }[] }[]
}

export type BrowserCase = { title: string; seconds: number }

const projects = new Map<string, CheckPlan["checks"][number]>([
  ["mcp", "smoke"],
  ["motion", "motion"],
  ["playgrounds", "playgrounds"],
  ["parity", "parity"],
])
const catalog = new Set(components.map((item) => item.name))

export function hasBrowserTests(plan: CheckPlan) {
  return [...projects.values()].some((id) => plan.checks.includes(id))
}

function cost(project: string, group: string, title: string) {
  if (project === "mcp") return title.startsWith("registry download") ? 0.1 : 10
  if (group === "shared") return 4
  if (project === "motion") return 3
  if (project === "parity") return 0.7
  return 1
}

export function browserCases(files: Suite[], plan: CheckPlan): BrowserCase[] {
  if (!hasBrowserTests(plan)) return []
  const cases: BrowserCase[] = []
  const found = new Map<string, Set<string>>()
  const names = plan.components && new Set(plan.components)
  const walk = (suite: Suite, titles: string[]) => {
    for (const spec of suite.specs ?? []) {
      for (const { projectName: project } of spec.tests) {
        const check = projects.get(project)
        if (check && !plan.checks.includes(check)) continue
        const group = titles[0] ?? ""
        if (check === "smoke") {
          if (plan.mcpSiteOnly && group === "fixtures") continue
        } else if (check && names && catalog.has(group) && !names.has(group)) continue
        if (!found.has(project)) found.set(project, new Set())
        found.get(project)!.add(group)
        const title = [`[${project}]`, suite.file, ...titles, spec.title].join(" › ")
        cases.push({ title, seconds: cost(project, group, spec.title) })
      }
    }
    for (const child of suite.suites ?? []) walk(child, [...titles, child.title])
  }
  for (const file of files) walk(file, [])
  for (const [project, check] of projects) {
    if (!plan.checks.includes(check)) continue
    const groups = found.get(project)
    if (!groups) throw new Error(`No tests selected for ${project}`)
    if (names && (check === "parity" || check === "playgrounds"))
      for (const name of names) if (!groups.has(name)) throw new Error(`Missing ${project} tests for ${name}`)
  }
  if (new Set(cases.map((item) => item.title)).size !== cases.length)
    throw new Error("Duplicate Playwright test names. Give each test a unique title within its project and file.")
  return cases
}

const playwright = fileURLToPath(import.meta.resolve("@playwright/test/cli"))
const manifestDir = "tests/results/shards"

export function listBrowserTests(plan: CheckPlan) {
  const listing = execFileSync(process.execPath, [playwright, "test", "--list", "--reporter=json"], {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  })
  return browserCases((JSON.parse(listing) as { suites: Suite[] }).suites, plan)
}

export function shardCount(cases: BrowserCase[]) {
  const seconds = cases.reduce((sum, item) => sum + item.seconds, 0)
  const targetWorkerSeconds = 75
  return Math.min(cases.length, 12, Math.max(1, Math.round(seconds / targetWorkerSeconds)))
}

export function splitTests(cases: BrowserCase[], count: number) {
  if (count < 1 || count > cases.length) throw new Error("Use between 1 and the number of selected tests for shards.")
  const shards = Array.from({ length: count }, () => ({ seconds: 0, tests: [] as string[] }))
  for (const item of cases.toSorted((a, b) => b.seconds - a.seconds)) {
    const shard = shards.reduce((a, b) => (a.seconds <= b.seconds ? a : b))
    shard.tests.push(item.title)
    shard.seconds += item.seconds
  }
  return shards.map(({ tests }) => tests)
}

export function writeTests(index: number, tests: string[]) {
  const path = join(manifestDir, index + ".txt")
  mkdirSync(manifestDir, { recursive: true })
  writeFileSync(path, tests.join("\n") + "\n")
  return path
}

function selectedTests({ plan, shard, tests }: BrowserSelection) {
  if (tests) return tests
  const cases = listBrowserTests(plan)
  return shard ? splitTests(cases, shard.count)[shard.index - 1] : cases.map((item) => item.title)
}

async function localPorts() {
  const servers = [createServer(), createServer()]
  try {
    await Promise.all(servers.map((server) => once(server.listen(0, "127.0.0.1"), "listening")))
    return servers.map((server) => {
      const address = server.address()
      if (!address || typeof address === "string") throw new Error("Could not allocate a local browser test port")
      return String(address.port)
    })
  } finally {
    for (const server of servers) server.close()
  }
}

if (import.meta.main) {
  const args = [playwright, "test"]
  if (process.env.SODIUM_BROWSER_PLAN) {
    const selection = JSON.parse(process.env.SODIUM_BROWSER_PLAN) as BrowserSelection
    args.push("--test-list", writeTests(selection.shard?.index ?? 1, selectedTests(selection)))
    if (!process.env.CI) [process.env.SODIUM_SITE_PORT, process.env.SODIUM_PARITY_PORT] = await localPorts()
  }
  const result = spawnSync(process.execPath, args, { stdio: "inherit" })
  if (result.error) throw result.error
  process.exitCode = result.status ?? 1
}
