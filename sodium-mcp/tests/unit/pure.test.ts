/** Pure helpers that shape every report. These run without a browser. */
import assert from "node:assert/strict"
import { test } from "node:test"
import { compactCapture } from "../../src/capture/compact.ts"
import { filmstripIndices } from "../../src/capture/record.ts"
import { CaptureStore, MAX_SAVED_CAPTURES, type CaptureRecord } from "../../src/capture/store.ts"
import { stateDelta } from "../../src/page/bridge.ts"
import { deepEqual, nearestIndex, rounded } from "../../src/util/json.ts"

test("nearestIndex picks the closest time and the earlier one on ties", () => {
  const times = [0, 10, 20, 40]
  assert.equal(nearestIndex(times, -5), 0)
  assert.equal(nearestIndex(times, 14), 1)
  assert.equal(nearestIndex(times, 15), 1)
  assert.equal(nearestIndex(times, 31), 3)
  assert.equal(nearestIndex(times, 99), 3)
})

test("filmstripIndices keeps the first and last frame and spaces the rest by time", () => {
  assert.deepEqual(filmstripIndices([0, 5, 9], 1), [2])
  assert.deepEqual(filmstripIndices([0, 5, 9], 6), [0, 1, 2])
  const picked = filmstripIndices([0, 1, 2, 3, 50, 51, 99, 100], 3)
  assert.deepEqual(picked, [0, 4, 7])
  const many = filmstripIndices(
    Array.from({ length: 100 }, (_, i) => i * 16),
    12,
  )
  assert.equal(many.length, 12)
  assert.deepEqual(
    many,
    many.toSorted((a, b) => a - b),
  )
  assert.equal(new Set(many).size, 12)
})

test("stateDelta reports added, removed and changed fields only", () => {
  const before = {
    components: [
      { ref: "a", label: "A", checked: false, description: "x" },
      { ref: "b", label: "B" },
    ],
  }
  const after = {
    components: [
      { ref: "a", label: "A", checked: true },
      { ref: "c", label: "C" },
    ],
  }
  assert.deepEqual(stateDelta(before as never, after as never), {
    added: [{ ref: "c", label: "C" }],
    removed: ["b"],
    changed: [{ ref: "a", checked: true, removedFields: ["description"] }],
  })
  assert.equal(stateDelta(before as never, before as never), null)
})

test("rounded and deepEqual normalize reports", () => {
  assert.deepEqual(rounded({ x: 1.23456, list: [0.1 + 0.2] }), { x: 1.235, list: [0.3] })
  assert.ok(deepEqual({ a: [1, { b: 2 }] }, { a: [1, { b: 2 }] }))
  assert.ok(!deepEqual({ a: 1 }, { a: 1, b: undefined }))
})

test("CaptureStore keeps twelve named captures and reports the one it evicts", () => {
  const store = new CaptureStore()
  const record = () => ({ report: {}, recording: [], frames: [], config: {} }) as CaptureRecord
  const records = Array.from({ length: MAX_SAVED_CAPTURES + 1 }, record)
  records.forEach((entry, i) => store.retain(`c${i}`, entry))
  assert.equal(store.names().length, MAX_SAVED_CAPTURES)
  assert.equal(records.at(-1)!.report.evictedCapture, "c0")
  assert.throws(() => store.get("c0"), /Capture 'c0' is unavailable/)
  assert.equal(store.get("latest"), records.at(-1))
})

test("compact watches retain the timing and range of movement between identical endpoints", () => {
  const points = Array.from({ length: 101 }, (_, i) => ({
    ms: i * 10,
    rect: [Math.min(i, 100 - i), 0, 20, 20],
    opacity: i >= 25 && i < 75 ? "1" : "0",
  }))
  const raw = { samples: points, elementTracks: [{ label: "panel", samples: points }], pointerTrace: points }
  const report = compactCapture(raw)
  const summary = report.elementTracks[0]
  assert.deepEqual(summary.rectMax, [50, 0, 20, 20])
  assert.deepEqual(summary.opacityRange, [0, 1])
  assert.deepEqual(summary.changeWindowsMs.opacity, [250, 750])
  assert.deepEqual(summary.samples, [points[0], points.at(-1)])
  assert.equal(report.pointerTraceCount, 101)
  assert.equal(report.pointerTrace.length, 8)
  assert.equal(raw.elementTracks[0].samples.length, 101)
  assert.ok(JSON.stringify(report).length < JSON.stringify(raw).length / 5)
})

test("compact motion groups sibling pieces per run and shares repeated easing curves", () => {
  const easing = "cubic-bezier(0.32, 0.72, 0, 1)"
  const piece = (element: string, parentElementId: string, ms: number) => ({
    element,
    parentElementId,
    target: "span",
    name: "transform",
    properties: ["transform"],
    durationMs: 220,
    delayMs: 0,
    easing: [easing],
    preexisting: false,
    finite: true,
    progress: [],
    ms,
    timelineStartMs: ms,
    endedMs: ms + 220,
    status: "finished",
    terminalEvents: [{ type: "finish", nearestFrameIndex: 8, currentTimeMs: 220 }],
  })
  const animations = [piece("a", "p", 20), piece("b", "p", 20), piece("c", "q", 20), piece("a", "p", 240)]
  const compact = compactCapture({ animations })
  assert.equal(compact.animations.length, 3)
  assert.deepEqual(compact.animations[0].additionalElements, ["b"])
  assert.equal(compact.easings[compact.animations[0].easingRef], easing)
  assert.equal(JSON.stringify(compact).split(easing).length, 2)
  assert.equal(animations.length, 4)
})

test("compact focus stacks shorten dependency URLs for paths and sequence steps and preserve the raw frames", () => {
  const frame =
    "restoreFocus (http://localhost:5173/node_modules/.pnpm/@ui-sdk+core@abc/node_modules/@ui-sdk/core/dist/foundation/kernel/modality.js?v=abc:119:8)"
  const result = { focusChange: { caller: frame, stack: [frame, "https://cdn.example/a.js?v=2:1:758"] } }
  const expected = ["restoreFocus (@ui-sdk/core/foundation/kernel/modality.js:119:8)", "a.js:1:758"]
  const direct = compactCapture({ actionResult: result }).actionResult.focusChange
  assert.deepEqual(direct.stack, expected)
  assert.equal(direct.caller, expected[0])
  const sequence = compactCapture({ actionResult: { steps: [{ kind: "path", result }] } })
  assert.deepEqual(sequence.actionResult.steps[0].result.focusChange, direct)
  assert.equal(result.focusChange.stack[0], frame)
})

test("compact production stacks keep enough of each path to distinguish same-named bundles", () => {
  const stack = [
    "open (https://example.com/_next/static/chunks/main.js?v=1:1:83)",
    "https://example.com/assets/main.js:7:21",
    "https://cdn.example/assets/main.js:1:9",
    "hover (https://cdn.example/assets/navigation.18fa6.mjs:4:73)",
  ]
  const { focusChange } = compactCapture({ actionResult: { focusChange: { stack } } }).actionResult
  assert.deepEqual(focusChange.stack, [
    "open (chunks/main.js:1:83)",
    "example.com/assets/main.js:7:21",
    "cdn.example/assets/main.js:1:9",
    "hover (navigation.18fa6.mjs:4:73)",
  ])
  assert.equal(focusChange.caller, focusChange.stack[0])
})
