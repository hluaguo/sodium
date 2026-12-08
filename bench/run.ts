/**
 * Sodium vs React render benchmark, and agent bridge vs browser automation.
 *
 *   pnpm bench                 # 10 runs, no CPU throttling
 *   pnpm bench --runs 20 --cpu 4
 *
 * Builds both apps for production, serves them, and drives headless Chromium
 * over CDP. Each run gets a fresh browser context. Results go to
 * bench/results/latest.json.
 * Set CHROME_PATH if Chromium isn't at /usr/bin/chromium.
 */
import { execFileSync } from "node:child_process"
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs"
import { createServer } from "node:http"
import { extname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { chromium, type CDPSession, type Page } from "playwright-core"

const root = fileURLToPath(new URL("..", import.meta.url))
const benchDir = join(root, "bench")
const arg = (name: string, fallback: number) => {
  const i = process.argv.indexOf(`--${name}`)
  return i > -1 ? Number(process.argv[i + 1]) : fallback
}
const RUNS = arg("runs", 10)
const CPU = arg("cpu", 1)
const ROWS = arg("rows", 1000)
const OPTIONS = 500
const CYCLES = 10
const AGENT_RUNS = Math.max(3, Math.ceil(RUNS / 2))
const FRAMEWORKS = ["solid", "react"] as const
type Framework = (typeof FRAMEWORKS)[number]

// ---------- Build and serve ----------

const vite = join(root, "node_modules/.bin/vite")
for (const app of FRAMEWORKS) {
  console.log(`Building ${app}…`)
  execFileSync(vite, ["build", "--config", join(benchDir, "vite.config.ts")], {
    cwd: root,
    env: { ...process.env, BENCH_APP: app },
    stdio: "inherit",
  })
}

const types: Record<string, string> = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
}
const dist = join(benchDir, "dist")
const server = createServer((req, res) => {
  const path = join(dist, decodeURIComponent(new URL(req.url ?? "/", "http://x").pathname))
  if (!path.startsWith(dist) || !existsSync(path) || !statSync(path).isFile()) {
    res.writeHead(404).end()
    return
  }
  res.writeHead(200, { "content-type": types[extname(path)] ?? "application/octet-stream" })
  createReadStream(path).pipe(res)
})
await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve))
const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/usr/bin/chromium",
  headless: true,
})
const chromiumVersion = browser.version()

// ---------- Helpers ----------

type Metrics = Record<"task" | "script" | "layout" | "style", number>

async function metrics(cdp: CDPSession): Promise<Metrics> {
  const { metrics } = (await cdp.send("Performance.getMetrics")) as { metrics: { name: string; value: number }[] }
  const get = (name: string) => (metrics.find((m) => m.name === name)?.value ?? 0) * 1000
  return {
    task: get("TaskDuration"),
    script: get("ScriptDuration"),
    layout: get("LayoutDuration"),
    style: get("RecalcStyleDuration"),
  }
}

async function heap(cdp: CDPSession) {
  await cdp.send("HeapProfiler.collectGarbage")
  await cdp.send("HeapProfiler.collectGarbage")
  const { usedSize } = (await cdp.send("Runtime.getHeapUsage")) as { usedSize: number }
  return usedSize / 1024 / 1024
}

async function domCounters(cdp: CDPSession) {
  const counters = (await cdp.send("Memory.getDOMCounters")) as { nodes: number; jsEventListeners: number }
  return { nodes: counters.nodes, listeners: counters.jsEventListeners }
}

async function open(framework: Framework, query = "") {
  // Reduced motion: Sodium's animations would otherwise make Playwright wait for them to settle.
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" })
  const page = await context.newPage()
  const errors: string[] = []
  page.on("pageerror", (e) => errors.push(e.message))
  const cdp = await context.newCDPSession(page)
  await cdp.send("Performance.enable")
  if (CPU > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: CPU })
  await page.goto(`${base}/${framework}/index.html${query}`, { waitUntil: "load" })
  await page.waitForFunction(() => "bench" in window)
  return { page, cdp, context, errors }
}

type Sample = { paint: number; sync: number } & Metrics
const samples: Record<Framework, Record<string, Sample[]>> = { solid: {}, react: {} }
const resources: Record<Framework, Record<string, number[]>> = { solid: {}, react: {} }
const push = <T>(store: Record<string, T[]>, key: string, value: T) => (store[key] ??= []).push(value)

async function measure(
  page: Page,
  cdp: CDPSession,
  framework: Framework,
  name: string,
  op: string,
  ...args: unknown[]
) {
  const before = await metrics(cdp)
  const timing = (await page.evaluate(([op, args]) => (window as any).bench.measure(op, ...(args as unknown[])), [
    op,
    args,
  ] as const)) as {
    paint: number
    sync: number
  }
  const after = await metrics(cdp)
  push(samples[framework], name, {
    ...timing,
    task: after.task - before.task,
    script: after.script - before.script,
    layout: after.layout - before.layout,
    style: after.style - before.style,
  })
}

const verify = (page: Page) =>
  page.evaluate(() => (window as any).bench.verify()) as Promise<{
    rows: number
    checked: number
    edited: number
    options: number
  }>

function expect(framework: Framework, what: string, actual: number, expected: number) {
  if (actual !== expected) throw new Error(`${framework}: ${what} is ${actual}, expected ${expected}`)
}

// ---------- Render benchmark ----------

async function renderRun(framework: Framework) {
  const { page, cdp, context, errors } = await open(framework)
  const baseline = await heap(cdp)

  await measure(page, cdp, framework, `Mount ${ROWS} rows`, "mount", ROWS)
  expect(framework, "rows", (await verify(page)).rows, ROWS)
  push(resources[framework], "Heap after mount (MB)", (await heap(cdp)) - baseline)
  const dom = await domCounters(cdp)
  push(resources[framework], "DOM nodes", dom.nodes)
  push(resources[framework], "Event listeners", dom.listeners)

  await measure(page, cdp, framework, "Toggle one switch", "toggleOne", Math.floor(ROWS / 2))
  expect(framework, "checked after one", (await verify(page)).checked, 1)
  await measure(page, cdp, framework, `Toggle all ${ROWS} switches`, "toggleAll")
  expect(framework, "checked after all", (await verify(page)).checked, ROWS - 1)
  await measure(page, cdp, framework, `Edit ${ROWS / 10} inputs`, "editEvery", 10)
  expect(framework, "edited", (await verify(page)).edited, ROWS / 10)
  await measure(page, cdp, framework, "Agent act on one switch", "agentAct", Math.floor(ROWS / 2))
  expect(framework, "checked after agent", (await verify(page)).checked, ROWS)
  await measure(page, cdp, framework, `Unmount ${ROWS} rows`, "clear")
  expect(framework, "rows after clear", (await verify(page)).rows, 0)

  await measure(page, cdp, framework, `Mount a ${OPTIONS}-item select`, "mountSelect", OPTIONS)
  await measure(page, cdp, framework, `Open the ${OPTIONS}-item select`, "openSelect")
  expect(framework, "options", (await verify(page)).options, OPTIONS)
  await measure(page, cdp, framework, "Close the select", "closeSelect")
  await page.evaluate(() => (window as any).bench.ops.clear())

  for (let i = 0; i < CYCLES; i++) {
    await page.evaluate((rows) => (window as any).bench.measure("mount", rows), ROWS)
    await page.evaluate(() => (window as any).bench.measure("clear"))
  }
  push(resources[framework], `Retained after ${CYCLES} mount/unmount cycles (MB)`, (await heap(cdp)) - baseline)

  if (errors.length) throw new Error(`${framework} page errors: ${errors.join("; ")}`)
  await context.close()
}

// ---------- Agent benchmark: bridge vs browser automation ----------

type AgentSample = { ms: number; calls: number; bytes: number }
const agentSamples: Record<string, AgentSample[]> = {}

const TASK_STEPS = [
  { ref: "Project name", action: "setValue", args: ["Atlas"] },
  { ref: "Region", action: "setValue", args: ["Asia Pacific"] },
  { ref: "Auto-deploy on push", action: "setChecked", args: [true] },
  { ref: "Email me when a deploy fails", action: "setChecked", args: [true] },
  { ref: "Save settings", action: "press", args: [] },
]

const savedText = (page: Page) => page.locator("[data-saved]").textContent()

/** What an agent does with ui-sdk's bridge: read the page once, then one act() with every step. */
async function viaBridge(framework: Framework) {
  const { page, context } = await open(framework, "?mode=task")
  const start = performance.now()
  const snapshot = await page.evaluate(() => JSON.stringify((window as any).bench.agent.snapshot()))
  const request = JSON.stringify({ steps: TASK_STEPS })
  const result = await page.evaluate(
    (steps) => (window as any).bench.agent.act({ steps }).then((r: unknown) => JSON.stringify(r)),
    TASK_STEPS,
  )
  await page.waitForFunction(() => document.querySelector("[data-saved]")?.textContent?.startsWith("Saved Atlas"))
  const ms = performance.now() - start
  if (!(await savedText(page))?.includes("ap-south"))
    throw new Error(`${framework} bridge: wrong result ${await savedText(page)}`)
  push(agentSamples, `${framework} · bridge`, { ms, calls: 2, bytes: snapshot.length + request.length + result.length })
  await context.close()
}

/**
 * What browser automation does (Playwright MCP, browser-use): read the
 * accessibility tree, act on one element, read the tree again, repeat.
 * A Select takes two actions: open it, then pick the option.
 */
async function viaBrowser(framework: Framework) {
  const { page, context } = await open(framework, "?mode=task")
  let calls = 0
  let bytes = 0
  const look = async () => {
    calls++
    bytes += (await page.locator("body").ariaSnapshot()).length
  }
  const act = async (description: object, action: () => Promise<void>) => {
    await action()
    bytes += JSON.stringify(description).length
    await look()
  }
  const start = performance.now()
  await look()
  await act({ type: "fill", ref: "Project name", text: "Atlas" }, () =>
    page.getByRole("textbox", { name: "Project name" }).fill("Atlas"),
  )
  await act({ type: "click", ref: "Region" }, () => page.getByRole("combobox", { name: "Region" }).click())
  await act({ type: "click", ref: "Asia Pacific" }, () => page.getByRole("option", { name: "Asia Pacific" }).click())
  await act({ type: "click", ref: "Auto-deploy on push" }, () =>
    page.getByRole("switch", { name: "Auto-deploy on push" }).click(),
  )
  await act({ type: "click", ref: "Email me when a deploy fails" }, () =>
    page.getByRole("checkbox", { name: "Email me when a deploy fails" }).click(),
  )
  await act({ type: "click", ref: "Save settings" }, () => page.getByRole("button", { name: "Save settings" }).click())
  await page.waitForFunction(() => document.querySelector("[data-saved]")?.textContent?.startsWith("Saved Atlas"))
  const ms = performance.now() - start
  if (!(await savedText(page))?.includes("ap-south"))
    throw new Error(`${framework} browser: wrong result ${await savedText(page)}`)
  push(agentSamples, `${framework} · browser automation`, { ms, calls, bytes })
  await context.close()
}

// ---------- Run ----------

for (let run = 1; run <= RUNS; run++) {
  // Alternate the order so neither framework always runs on a warmer machine.
  for (const framework of run % 2 ? FRAMEWORKS : [...FRAMEWORKS].reverse()) await renderRun(framework)
  process.stdout.write(`\rRender runs: ${run}/${RUNS}`)
}
console.log()
for (let run = 1; run <= AGENT_RUNS; run++) {
  for (const framework of FRAMEWORKS) {
    await viaBridge(framework)
    await viaBrowser(framework)
  }
  process.stdout.write(`\rAgent runs: ${run}/${AGENT_RUNS}`)
}
console.log()

await browser.close()
server.close()

// ---------- Report ----------

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b)
  const mid = sorted.length >> 1
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}
const round = (n: number, digits = 2) => Number(n.toFixed(digits))
const pkg = (name: string) =>
  JSON.parse(readFileSync(join(root, "node_modules", name, "package.json"), "utf8")).version as string

const render = Object.keys(samples.solid).map((name) => {
  const pick = (framework: Framework, key: keyof Sample) => round(median(samples[framework][name].map((s) => s[key])))
  return {
    name,
    solid: {
      paint: pick("solid", "paint"),
      sync: pick("solid", "sync"),
      cpu: pick("solid", "task"),
      script: pick("solid", "script"),
    },
    react: {
      paint: pick("react", "paint"),
      sync: pick("react", "sync"),
      cpu: pick("react", "task"),
      script: pick("react", "script"),
    },
  }
})
const resourceRows = Object.keys(resources.solid).map((name) => ({
  name,
  solid: round(median(resources.solid[name])),
  react: round(median(resources.react[name])),
}))
const agent = Object.entries(agentSamples).map(([name, list]) => ({
  name,
  ms: round(median(list.map((s) => s.ms)), 1),
  calls: median(list.map((s) => s.calls)),
  bytes: Math.round(median(list.map((s) => s.bytes))),
  tokens: Math.round(median(list.map((s) => s.bytes)) / 4),
}))

const results = {
  date: new Date().toISOString(),
  environment: {
    chromium: chromiumVersion,
    cpuThrottle: CPU,
    runs: RUNS,
    agentRuns: AGENT_RUNS,
    rows: ROWS,
    node: process.version,
    platform: `${process.platform} ${process.arch}`,
    versions: {
      "solid-js": pkg("solid-js"),
      "@ui-sdk/solid": pkg("@ui-sdk/solid"),
      react: pkg("react"),
      "react-dom": pkg("react-dom"),
      "@ui-sdk/react": pkg("@ui-sdk/react"),
    },
  },
  render,
  resources: resourceRows,
  agent,
}

mkdirSync(join(benchDir, "results"), { recursive: true })
writeFileSync(join(benchDir, "results", "latest.json"), JSON.stringify(results, null, 2) + "\n")

const ratio = (react: number, solid: number) => (solid > 0 ? `${(react / solid).toFixed(1)}×` : "–")
console.log(`\nMedian of ${RUNS} runs · ${ROWS} rows · CPU throttle ${CPU}× · Chromium ${chromiumVersion}\n`)
console.table(
  Object.fromEntries(
    render.map((r) => [
      r.name,
      {
        "Solid ms": r.solid.paint,
        "React ms": r.react.paint,
        "React/Solid": ratio(r.react.paint, r.solid.paint),
        "Solid CPU ms": r.solid.cpu,
        "React CPU ms": r.react.cpu,
      },
    ]),
  ),
)
console.table(
  Object.fromEntries(
    resourceRows.map((r) => [r.name, { Solid: r.solid, React: r.react, "React/Solid": ratio(r.react, r.solid) }]),
  ),
)
console.table(
  Object.fromEntries(agent.map((a) => [a.name, { "Time ms": a.ms, "Tool calls": a.calls, "≈Tokens": a.tokens }])),
)
console.log("Wrote bench/results/latest.json")
