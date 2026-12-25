import assert from "node:assert/strict"
import { test } from "node:test"
import { compactCapture } from "../../sodium-mcp/src/capture/compact.ts"
import { direct, timebase, type DirectedFilm, type FilmPlan } from "../kit/shared/direct.ts"
import { fromCapture } from "../kit/shared/take.ts"

const raw = {
  captureEndedMs: 1000,
  recordedFrameTimesMs: [0, 140, 200, 220, 300, 520, 990],
  actionStartedMs: 100,
  viewport: { width: 800, height: 600 },
  events: [
    { type: "pointerdown", ms: 140 },
    { type: "click", ms: 200 },
  ],
  visualMotion: {
    firstChangeMs: 220,
    lastChangeMs: 520,
    changes: [
      { frameIndex: 3, ms: 220, changedPixels: 20 },
      { frameIndex: 4, ms: 300, changedPixels: 250 },
      { frameIndex: 5, ms: 520, changedPixels: 10 },
    ],
  },
}

function near(actual: number, expected: number) {
  assert.ok(Math.abs(actual - expected) < 1e-10, `${actual} should be ${expected}`)
}

function review(film: DirectedFilm) {
  const times = film.samples.map(([at]) => at * film.duration)
  assert.deepEqual(
    times,
    times.toSorted((a, b) => a - b),
  )
  return times
}

test("raw changes and compact peaks select the same recorded frame", () => {
  const full = fromCapture(raw)
  const compact = fromCapture(compactCapture(raw))
  assert.deepEqual(full.marks, compact.marks)
  assert.deepEqual(full.samples, compact.samples)
  for (const plan of [full, compact]) {
    const film = direct(plan, [])
    near(film.time("peak"), 0.85)
    assert.equal(film.samples[2][1], "See the change")
    near(review(film)[2], 0.85)
  }
})

test("moving a click retimes the review, poster, pointer, and cue without changing observations", () => {
  const report = { ...raw, pointerTrace: [{ type: "pointermove", ms: 300, x: 400, y: 300 }] }
  for (const source of [report, compactCapture(report)]) {
    const plan: FilmPlan = JSON.parse(JSON.stringify(fromCapture(source)))
    const takes = structuredClone(plan.takes)
    plan.marks!.click = 1.05
    plan.sounds = [{ at: "peak", sound: "press" }]
    const film = direct(plan, [])
    near(film.time("press"), 0.99)
    near(film.time("peak"), 1.1125)
    near(film.trace("peak").takes[0].seconds, 0.3)
    near(film.trace("change").takes[0].seconds, 0.22)
    near(film.trace("input").takes[0].seconds, 0.1)
    near(film.time(plan.shots[0].cursor!.keys[0].at), 1.1125)
    near(film.cues[0].at * film.duration, 1.1125)
    near(film.poster * film.duration, 1.1125)
    const times = review(film)
    near(times[2], 1.1125)
    near(film.trace(times[3]).takes[0].seconds, 0.65)
    plan.marks!.click = 1.4
    near(review(direct(plan, []))[2], 1.41875)
    assert.deepEqual(plan.takes, takes)
  }
})

test("explicit editorial marks and sample overrides stay pinned", () => {
  const plan = fromCapture(raw)
  plan.marks!.click = 1.05
  plan.marks!.peak = 1.2
  plan.samples![3][0] = 1.45
  const film = direct(plan, [])
  near(film.time("peak"), 1.2)
  near(review(film)[2], 1.2)
  near(review(film)[3], 1.45)
})

test("the earliest maximum wins even when it coincides with the first change", () => {
  const changes = raw.visualMotion.changes.map((change) => ({ ...change, changedPixels: 250 }))
  const tied = { ...raw, visualMotion: { ...raw.visualMotion, changes } }
  for (const source of [tied, compactCapture(tied), { ...tied, visualMotion: { changes: changes.toReversed() } }]) {
    const film = direct(fromCapture(source), [])
    near(film.time("peak"), 0.77)
    near(review(film)[2], 0.77)
  }
})

test("missing motion produces a labeled estimate that follows the recording", () => {
  const empty = { ...raw, visualMotion: { firstChangeMs: null, lastChangeMs: null, changes: [] } }
  for (const source of [empty, compactCapture(empty), { ...raw, visualMotion: undefined }]) {
    const plan = fromCapture(source)
    assert.equal(plan.marks!.peak, undefined)
    assert.match(plan.samples![2][1], /estimate/i)
    near(review(direct(plan, []))[2], 0.99)
    plan.marks!.click = 1.4
    const film = direct(plan, [])
    near(film.trace(review(film)[2]).takes[0].seconds, 0.44)
  }
})

test("the inverse distinguishes a shared endpoint, a hold and repeated crossings", () => {
  const clock = timebase({
    takes: {
      screen: {
        until: 4,
        from: 0,
        to: 0,
        pins: [
          { on: 1, second: 1 },
          { on: 2, second: 1 },
          { on: 3, second: 2 },
        ],
      },
    },
  })
  near(clock.read("screen@2s"), 3)
  assert.throws(() => clock.read("screen@1s"), /ambiguous.*hold/i)
  assert.throws(() => clock.read("screen@0.5s"), /ambiguous.*reverse/i)
  near(clock.read("screen@0.5s#1"), 0.5)
  near(clock.read("screen@0.5s#4"), 3.75)
  assert.throws(() => clock.read("screen@3s"), /outside/i)
})

test("a release sharing a click timestamp follows the edited contact", () => {
  const plan = fromCapture({ ...raw, events: [raw.events[0], { type: "pointerup", ms: 200 }, raw.events[1]] })
  plan.marks!.click = 1.05
  const film = direct(plan, [])
  near(film.time("press"), 0.99)
  near(film.time("release"), 1.05)
  near(review(film)[2], 1.1125)
})

test("raw submillisecond peaks use the same precision as compact reports", () => {
  const changes = [{ ms: 300.0035, changedPixels: 250, frameIndex: 4 }]
  const report = { ...raw, visualMotion: { changes } }
  const plan = fromCapture(report)
  assert.deepEqual(plan.marks, fromCapture(compactCapture(report)).marks)
  near(direct(plan, []).time("peak"), 0.850004)
})

test("a held peak requires an explicit film time or an unambiguous segment", () => {
  const plan = fromCapture(raw)
  plan.takes!.screen.pins!.push({ on: 1, second: 0.3 }, { on: 1.1, second: 0.3 })
  assert.throws(() => direct(plan, []), /ambiguous.*screen@0.3s.*hold/i)
  plan.marks!.peak = "screen@0.3s#5"
  near(review(direct(plan, []))[2], 1.1)
  plan.marks!.peak = 1.05
  near(review(direct(plan, []))[2], 1.05)
})

test("follow camera zoom stays after contact even when the click moves past its old position", () => {
  const plan = fromCapture({ ...raw, samples: [{ rect: [100, 100, 50, 50] }] }, { follow: true })
  plan.marks!.click = 1.05
  const film = direct(plan, [])
  const zoom = plan.shots[0].camera![2]
  assert.ok(film.time(zoom.at) > film.time("click"))
  near(film.trace(zoom.at).takes[0].seconds, 0.33)
  near(film.trace(zoom.at).shots[0].camera.zoom, zoom.zoom)
})
