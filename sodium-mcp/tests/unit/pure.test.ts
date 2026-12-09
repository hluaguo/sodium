/** Pure helpers that shape every report. These run without a browser. */
import assert from "node:assert/strict"
import { test } from "node:test"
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
