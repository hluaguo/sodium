import assert from "node:assert/strict"
import { execFile } from "node:child_process"
import { mkdtemp, readFile, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test, type TestContext } from "node:test"
import { fileURLToPath } from "node:url"
import { loadImage } from "@napi-rs/canvas"
import { parseCommand } from "../../src/cli-commands.ts"
import { connect, serve, type Report } from "../harness.ts"

const cli = fileURLToPath(new URL("../../src/cli.ts", import.meta.url))

function run(args: string[], env: Record<string, string> = {}) {
  return new Promise<{ code: number; stdout: string; stderr: string }>((resolve, reject) => {
    execFile(
      process.execPath,
      [cli, ...args],
      { env: { ...process.env, ...env }, timeout: 30000 },
      (error, stdout, stderr) => {
        const code = error ? error.code : 0
        if (typeof code !== "number") return reject(error)
        resolve({ code, stdout, stderr })
      },
    )
  })
}

async function report(args: string[], code = 0, env?: Record<string, string>): Promise<Report> {
  const result = await run(args, env)
  assert.equal(result.code, code, result.stderr || result.stdout)
  assert.equal(result.stderr, "")
  assert.equal(result.stdout.trim().split("\n").length, 1)
  return JSON.parse(result.stdout)
}

test("both bin names share the entry point, help and package version", async () => {
  const pkg = JSON.parse(await readFile(new URL("../../package.json", import.meta.url), "utf8"))
  assert.deepEqual(pkg.bin, { "sodium-mcp": "dist/cli.js", sodium: "dist/cli.js" })
  for (const option of ["-h", "--help", "help", "-v", "--version"]) {
    const { code, stdout, stderr } = await run([option])
    assert.equal(code, 0, stderr)
    if (option === "-v" || option === "--version") assert.equal(stdout.trim(), pkg.version)
    else
      for (const name of [
        "serve",
        "components",
        "find",
        "inspect",
        "capture",
        "compare",
        "--out",
        "--fail-on-findings",
      ])
        assert.ok(stdout.includes(name), name)
  }
})

test("serve honors explicit tool selection over the environment", async (t) => {
  const { client, close } = await connect({ SODIUM_MCP_TOOLS: "browser" }, ["serve", "--tools=registry"])
  t.after(close)
  assert.deepEqual(
    (await client.listTools()).tools.map((tool) => tool.name),
    ["sodium_components"],
  )
})

test("registry arguments preserve query words, optional recipe slug and source ranges", () => {
  const search = parseCommand([
    "find",
    "file",
    "upload",
    "--layer",
    "block",
    "--uses",
    "button",
    "--direct",
    "--limit=2",
    "--offset",
    "4",
  ])
  assert.equal(search.command, "components")
  assert.equal(search.input.query, "file upload")
  assert.equal(search.input.layer, "block")
  assert.equal(search.input.uses, "button")
  assert.equal(search.input.direct, true)
  assert.equal(search.input.limit, 2)
  assert.equal(search.input.offset, 4)
  const source = parseCommand([
    "components",
    "--name",
    "button",
    "--source",
    "variant/with-icon",
    "--start-line",
    "8",
    "--lines=40",
  ])
  assert.equal(source.command, "components")
  assert.equal(source.input.start_line, 8)
  assert.equal(source.input.lines, 40)
  assert.equal(source.input.source, "variant/with-icon")
  const list = parseCommand(["components", "csv", "--recipe", "--framework=react"])
  assert.equal(list.command, "components")
  assert.equal(list.input.recipe, true)
  const plan = parseCommand(["components", "--recipe", "export-table-csv", "--tokens", "tailwind"])
  assert.equal(plan.command, "components")
  assert.equal(plan.input.recipe, "export-table-csv")
  assert.equal(plan.input.tokens, "tailwind")
})

test("browser options translate to tool inputs, with opt-in images and one action", () => {
  const inspect = parseCommand([
    "inspect",
    "http://localhost",
    "--width=800",
    "--height=600",
    "--viewports",
    "360,768,1280",
    "--theme",
    "dark",
    "--reduced-motion",
    "--no-audit",
    "--region",
    "#panel",
    "--full-region",
    "--scroll-y",
    "0",
    "--style",
    "background",
    "--padding=4",
    "--a11y",
    "--document",
    "--performance",
    "--fail-on-findings",
  ])
  assert.equal(inspect.command, "inspect")
  assert.deepEqual(inspect.page, {
    url: "http://localhost",
    width: 800,
    height: 600,
    theme: "dark",
    reduced_motion: true,
    snapshot: "none",
  })
  assert.deepEqual(inspect.input, {
    viewports: [360, 768, 1280],
    region: "#panel",
    full_region: true,
    scroll_y: 0,
    style_property: "background",
    padding: 4,
    audit: false,
    accessibility: true,
    document: true,
    performance: true,
    image: false,
  })
  assert.equal(inspect.failOnFindings, true)
  for (const kind of ["click", "hover", "focus", "key", "idle"]) {
    const input = kind === "idle" ? [] : [kind === "key" ? "Tab" : "#go"]
    const command = parseCommand([
      "capture",
      "http://localhost",
      "--" + kind,
      ...input,
      "--frames=12",
      "--duration",
      "300",
      "--show-cursor",
      "--playback-rate",
      "0.5",
      "--accessibility",
    ])
    assert.equal(command.command, "capture")
    assert.deepEqual(
      command.input.action,
      kind === "idle" ? { kind } : kind === "key" ? { kind, key: "Tab" } : { kind, target: "#go" },
    )
    assert.equal(command.input.frames, 12)
    assert.equal(command.input.duration_ms, 300)
    assert.equal(command.input.playback_rate, 0.5)
    assert.ok(command.input.show_cursor && command.input.accessibility)
  }
})

test("reject invalid commands, flags, options and ambiguous actions", async () => {
  for (const args of [
    ["unknown"],
    ["inspect"],
    ["inspect", "url", "--bogus"],
    ["inspect", "url", "--viewports=320,,1280"],
    ["capture", "url", "--click", "button", "--idle"],
    ["compare", "url"],
    ["compare", "--url", "url"],
    ["components", "--layer", "other"],
    ["components", "--lines", "xx"],
  ])
    assert.throws(() => parseCommand(args), args.join(" "))
  const bad = await run(["capture", "http://localhost", "--frames", "13"], { CHROME_PATH: "/missing" })
  assert.equal(bad.code, 1)
  assert.match(JSON.parse(bad.stderr).error, /frames/)
  assert.equal(bad.stdout, "")
})

test("components and find read a local registry without Chrome or an MCP connection", async (t) => {
  const dialog = { name: "dialog", title: "Dialog", type: "registry:ui", meta: { layer: "component", requires: [] } }
  const server = await serve({
    "r/react/index.json": JSON.stringify({ items: [dialog], recipes: [] }),
    "r/react/dialog.json": JSON.stringify({
      ...dialog,
      files: [{ path: "dialog.css", content: "first\nsecond\nthird" }],
    }),
  })
  t.after(() => server.close())
  const env = { CHROME_PATH: "/missing", SODIUM_MCP_TOOLS: "invalid", SODIUM_REGISTRY_URL: server.url }
  const result = await report(["find", "modals", "--framework", "react"], 0, env)
  assert.equal(result.framework, "react")
  assert.equal(result.items[0].name, "dialog")
  const source = await report(
    ["components", "--framework=react", "--name", "dialog", "--source=dialog.css", "--start-line=2", "--lines=1"],
    0,
    env,
  )
  assert.equal(source.code, "second\n")
  assert.equal(source.nextLine, 3)
  const missing = await run(["components", "--framework=react", "--name=dilaog"], env)
  assert.equal(missing.code, 1)
  assert.deepEqual(JSON.parse(missing.stderr).didYouMean, ["dialog"])
})

async function fixture(t: TestContext) {
  const dir = await mkdtemp(join(tmpdir(), "sodium-cli-"))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const server = await serve({
    "index.html": `<!doctype html><title>CLI</title>
      <style>button { width:80px; height:44px; background:black }
      @media(prefers-reduced-motion: reduce) { button { background:red } }
      @media(min-width: 700px) { #unnamed { display:none } }</style>
      <button id="save" aria-label="Save" onclick="this.setAttribute('aria-pressed','true')"></button>
      <button id="unnamed"></button>`,
    "overflow.html": '<div style="width:2000px">Overflow</div>',
  })
  t.after(() => server.close())
  return { url: server.url, dir }
}

async function jpeg(path: string) {
  const bytes = await readFile(path)
  assert.equal(bytes.readUInt16BE(), 0xffd8)
  const image = await loadImage(bytes)
  assert.ok(image.width > 0 && image.height > 0)
}

test("inspect exits 2 on layout or accessibility findings and returns the JSON report for CI", async (t) => {
  const { url, dir } = await fixture(t)
  const issue = await report(["inspect", url, "--width", "360", "--a11y", "--fail-on-findings"], 2)
  assert.equal(issue.auditSummary.total, 0)
  assert.equal(issue.accessibility.byIssue["missing-accessible-name"], 1)
  assert.equal(issue.captureId, undefined)
  const out = join(dir, "views.jpg")
  const sweep = await report(
    ["inspect", url, "--viewports=900,360", "--no-audit", "--accessibility", "--fail-on-findings", "--out", out],
    2,
  )
  assert.equal(sweep.viewports[0].accessibility.total, 0)
  assert.equal(sweep.viewports[1].accessibility.total, 1)
  await jpeg(out)
  const layout = await report(["inspect", url + "overflow.html", "--fail-on-findings"], 2)
  assert.ok(layout.auditSummary.total > 0)
  const clean = await report(["inspect", url, "--a11y", "--fail-on-findings"])
  assert.equal(clean.accessibility.total, 0)
})

test("capture writes a cropped filmstrip and exits cleanly on a failed target", async (t) => {
  const { url, dir } = await fixture(t)
  const out = join(dir, "capture.jpg")
  const capture = await report([
    "capture",
    url,
    "--click=#save",
    "--region",
    "target",
    "--duration=100",
    "--frames=3",
    "--out",
    out,
  ])
  assert.ok(capture.captureRegion.width < 200)
  assert.ok(capture.frameTimesMs.length > 0 && capture.frameTimesMs.length <= 3)
  await jpeg(out)
  const failed = await run(["capture", url, "--hover", "#missing"])
  assert.equal(failed.code, 1)
  assert.match(JSON.parse(failed.stderr).error, /#missing/)
})

test("compare reopens the page with reduced motion or a second URL and reports elapsed-time pairs", async (t) => {
  const { url, dir } = await fixture(t)
  const out = join(dir, "comparison.jpg")
  const comparison = await report([
    "compare",
    "--url",
    url,
    "--reduced-motion-candidate",
    "--click",
    "#save",
    "--region=target",
    "--duration=100",
    "--frames=3",
    "--diff",
    "--out",
    out,
  ])
  assert.deepEqual(comparison.configurationDifferences.reducedMotion, { baseline: false, candidate: true })
  assert.ok(comparison.visualDiff.changedPairs > 0)
  assert.equal(comparison.visualDiff.pairsCompared, comparison.framePairs.length)
  assert.ok(comparison.measurements.recordedFrames.baseline > 0)
  await jpeg(out)
  const two = await report(["compare", url, url + "overflow.html", "--idle", "--duration=100"])
  assert.equal(two.configurationDifferences.url.candidate, url + "overflow.html")
  assert.ok(two.framePairs[0].pixelDiff.changedPixels > 0)
})
