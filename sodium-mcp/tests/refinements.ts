/**
 * Motion regressions over real Sodium MCP stdio (requires a running docs site).
 * Usage: node tests/refinements.ts [site URL, default http://127.0.0.1:5173] [viewport width, default 1280]
 */
import assert from "node:assert/strict"
import { mkdir, writeFile } from "node:fs/promises"
import { connect, jpegBytes, truthy, type Report } from "./harness.ts"

const BASE = (process.argv[2] ?? "http://127.0.0.1:5173").replace(/\/$/, "")
const WIDTH = Number(process.argv[3] ?? 1280)
const OUT = new URL(`results/mcp-refinements/${WIDTH}/`, import.meta.url)

const click = (name: string, holdMs?: number) => ({
  kind: "click",
  target: { by: "role", role: "button", name, scope: ".stage-demo" },
  ...(holdMs === undefined ? {} : { hold_ms: holdMs }),
})

const act = (...steps: [string, string, ...unknown[]][]) => ({
  kind: "act",
  steps: steps.map(([ref, action, ...args]) => ({ ref, action, args })),
})

const sequence = (...steps: [number, Report][]) => ({
  kind: "sequence",
  steps: steps.map(([delay, action]) => ({ action, delay_ms: delay })),
})

const track = (report: Report, label: string): Report[] =>
  report.elementTracks.find((t: Report) => t.label === label).samples

function noGhosts(report: Report) {
  assert.ok(
    track(report, "ghost").every((s) => s.matchCount === 0),
    "Outgoing visual copies must not exist",
  )
}

/** Watch tracks only emit on changes: carry each last sample forward. */
function noOverlap(report: Report, left: string, right: string) {
  const a = track(report, left)
  const b = track(report, right)
  const times = [...new Set([...a, ...b].map((s) => s.ms as number))].toSorted((x, y) => x - y)
  for (const ms of times) {
    const [first, second] = [a, b].map((samples) => samples.findLast((s) => s.ms <= ms))
    if (!first?.rect || !second?.rect) continue
    if (Math.min(Number(first.opacity), Number(second.opacity)) <= 0.1) continue
    const [x, y, w, h] = first.rect
    const [X, Y, W, H] = second.rect
    const apart = Math.min(x + w, X + W) - Math.max(x, X) <= 1 || Math.min(y + h, Y + H) - Math.max(y, Y) <= 1
    assert.ok(apart, JSON.stringify({ left, right, ms, first: first.rect, second: second.rect }))
  }
}

await mkdir(OUT, { recursive: true })
const mcp = await connect()
try {
  const record = async (name: string, path: string, action: Report, watches: Report = {}, reduced = false) => {
    await mcp.call("sodium_open", { url: BASE + path, width: WIDTH, height: 900, reduced_motion: reduced })
    const [data, images] = await mcp.call("sodium_capture", {
      action,
      watches,
      region: { by: "css", value: ".stage-demo" },
      duration_ms: 350,
      frames: 12,
      accessibility: true,
      compact: false,
    })
    await writeFile(new URL(`${name}.json`, OUT), JSON.stringify(data, null, 2))
    await writeFile(new URL(`${name}.jpg`, OUT), jpegBytes(images))
    assert.ok(data.actionResult?.ok ?? true, JSON.stringify(data.actionResult))
    if (reduced) {
      // A bridge-driven disclosure has no recent physical input. Chromium
      // counts its intended reflow toward CLS even when it opens instantly.
      let findings: Report[] = data.findings
      if (action.kind === "act" && ["tree", "reasoning", "collapsible", "accordion"].includes(name)) {
        findings = findings.filter((f) => f.issue !== "layout-shift")
      }
      assert.ok(!truthy(findings), JSON.stringify(findings))
    }
    console.log(`${name}: captured ${data.recordedFrameTimesMs.length} browser frames`)
    return data
  }

  const ghost = ".stage-demo [data-sd-flip-exit]"
  const signIn = await record(
    "sign-in",
    "/blocks/sign-in",
    sequence([0, click("Continue with passkey")], [160, click("Sign out")]),
    { view: ".stage-demo [data-si-view]:not([data-sd-flip-exit] *)", ghost },
  )
  noGhosts(signIn)
  assert.ok(track(signIn, "view").every((s) => !s.rect || s.opacity === "1"))

  const keys = await record(
    "api-keys",
    "/blocks/api-keys",
    sequence([0, act(["Key name", "setValue", "UI demo key"])], [60, click("Create key")], [400, click("Done")]),
    {
      new: ".stage-demo [data-ak-item='key:new-1']",
      old: ".stage-demo [data-ak-item='key:production']",
      ghost,
      reveal: ".stage-demo [data-ak-reveal]",
    },
  )
  noGhosts(keys)
  noOverlap(keys, "new", "old")
  assert.equal(track(keys, "reveal").at(-1)!.matchCount, 0)

  const team = await record(
    "team-members",
    "/blocks/team-members",
    sequence([0, act(["Email address", "setValue", "lin@example.com"])], [60, click("Send invite")]),
    { new: ".stage-demo [data-tm-item='invite:invite-1']", old: ".stage-demo [data-tm-item='invite:edsger']" },
  )
  assert.ok(track(team, "new").some((s) => s.matchCount === 1))
  noOverlap(team, "new", "old")

  const island = await record(
    "dynamic-island",
    "/components/dynamic-island",
    sequence([0, click("Expanded")], [500, click("Idle")]),
    { readout: ".stage-demo [data-sd-island-readout]", actions: ".stage-demo [data-sd-island-actions]" },
  )
  noOverlap(island, "readout", "actions")

  for (const [label, holdMs] of [
    ["cancel", 300],
    ["confirm", 1200],
  ] as const) {
    const hold = await record(
      `hold-${label}`,
      "/components/hold-to-confirm",
      click("Hold to archive", holdMs),
      { fill: ".stage-demo [data-sd-hold-fill]" },
      true,
    )
    assert.ok(track(hold, "fill").every((s) => !s.rect || s.scale === "none"))
  }

  for (const [name, route, action] of [
    ["tree", "components", act(["Project files", "expand", "docs"], ["Project files", "setValue", "docs/guide.md"])],
    ["reasoning", "components", act(["Reasoning", "setOpen", true])],
    ["collapsible", "components", act(["Skip build cache", "setChecked", true])],
    ["accordion", "components", act(["Members", "open"])],
    ["scroll-scene", "blocks", act(["Chapters", "setValue", "orbit"], ["Next chapter", "press"])],
  ] as const) {
    await record(name, `/${route}/${name}`, action, {}, true)
  }
  console.log("Verified readable content, non-overlapping tracks and reduced-motion policy over Sodium MCP.")
} finally {
  await mcp.close()
}
