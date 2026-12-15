import assert from "node:assert/strict"
import { test } from "node:test"
import { createCanvas, loadImage } from "@napi-rs/canvas"
import { compareCaptures } from "../../src/capture/compare.ts"
import { CaptureStore } from "../../src/capture/store.ts"
import { comparisonSheet, imageSize, visualMotion, type ComparedCapture } from "../../src/images/sheets.ts"

function frame(width = 16, height = 12, patch?: [number, number, number, number], color = "#000") {
  const canvas = createCanvas(width, height)
  const ctx = canvas.getContext("2d")
  ctx.fillStyle = "#fff"
  ctx.fillRect(0, 0, width, height)
  if (patch) {
    ctx.fillStyle = color
    ctx.fillRect(...patch)
  }
  return canvas.encodeSync("png")
}

function capture(...images: Buffer[]): ComparedCapture {
  return { recording: images.map((data, i) => ({ ms: i * 100, data })), actionStartedMs: 0 }
}

test("comparisonSheet keeps two columns by default and reports identical frames", async () => {
  const still = capture(frame())
  const { image, pairs } = await comparisonSheet([still, still], 6)
  assert.ok(image)
  assert.equal((await imageSize(image)).width, 768)
  assert.deepEqual(image, (await comparisonSheet([still, still], 6, undefined, false)).image)
  assert.equal(pairs.length, 1)
  assert.deepEqual(pairs[0].pixelDiff, { changedPixels: 0, changedPercent: 0, identical: true, diffBounds: null })
})

test("pixel differences use the visualMotion channel and minimum pixel thresholds", async () => {
  const white = frame()
  const threshold = frame(16, 12, [0, 0, 16, 12], "#fff3ff")
  const noise = frame(16, 12, [0, 0, 3, 1], "#f2ffff")
  const changed = frame(16, 12, [14, 10, 2, 2], "#fffff2")
  const { pairs } = await comparisonSheet([capture(white), capture(threshold, noise, changed)], 3, [0, 100, 200])
  assert.deepEqual(
    pairs.map((pair) => pair.pixelDiff),
    [
      { changedPixels: 0, changedPercent: 0, identical: true, diffBounds: null },
      { changedPixels: 3, changedPercent: 1.56, identical: true, diffBounds: null },
      { changedPixels: 4, changedPercent: 2.08, identical: false, diffBounds: { x: 14, y: 10, width: 2, height: 2 } },
    ],
  )
  const motion = await visualMotion(capture(white, threshold, white, noise, white, changed).recording)
  assert.deepEqual(motion.changes, [{ frameIndex: 5, ms: 500, changedPixels: 4 }])
})

test("the third JPEG column dims unchanged areas and highlights changes at the candidate's scale", async () => {
  const before = capture(frame(768, 384))
  const after = capture(frame(768, 384, [128, 64, 192, 96]))
  const plain = await comparisonSheet([before, after], 3)
  const diff = await comparisonSheet([before, after], 3, undefined, true)
  assert.deepEqual(diff.pairs, plain.pairs)
  assert.deepEqual(diff.pairs[0].pixelDiff, {
    changedPixels: 18432,
    changedPercent: 6.25,
    identical: false,
    diffBounds: { x: 128, y: 64, width: 192, height: 96 },
  })
  assert.ok(diff.image)
  assert.equal(diff.image.readUInt16BE(), 0xffd8)
  const image = await loadImage(diff.image)
  assert.deepEqual([image.width, image.height], [1152, 240])
  const ctx = createCanvas(image.width, image.height).getContext("2d")
  ctx.drawImage(image, 0, 0)
  const [r, g, b] = ctx.getImageData(768 + 112, 24 + 56, 1, 1).data
  assert.ok(r > 235 && g < 65 && b > 80 && b < 120)
  const unchanged = ctx.getImageData(768 + 300, 24 + 100, 1, 1).data
  assert.ok(unchanged.slice(0, 3).every((channel) => channel > 70 && channel < 85))
})

test("compareCaptures summarizes aligned pairs and reports original dimensions for mismatches", async () => {
  const store = new CaptureStore()
  const before = capture(frame())
  const after = capture(frame(), frame(16, 12, [0, 2, 8, 6]), frame(12, 16))
  for (const [name, { recording }] of [
    ["before", before],
    ["after", after],
  ] as const) {
    store.retain(name, { recording, frames: recording, report: {}, config: {} })
  }
  const { report, image } = await compareCaptures(store, "before", "after", 3, [10, 80, 220], true)
  assert.ok(image)
  assert.equal((await imageSize(image)).width, 1152)
  assert.deepEqual(report.visualDiff, {
    pairsCompared: 3,
    identicalPairs: 1,
    changedPairs: 1,
    sizeMismatchPairs: 1,
    maxChangedPercent: 25,
  })
  assert.deepEqual(report.framePairs[1].candidate, { frameIndex: 1, elapsedMs: 100, outsideRange: false })
  assert.deepEqual(report.framePairs[2].pixelDiff, {
    sizeMismatch: true,
    baselineSize: { width: 16, height: 12 },
    candidateSize: { width: 12, height: 16 },
  })
  assert.ok(!("baselineElements" in report || "candidateElements" in report))

  const metrics = await compareCaptures(store, "before", "after", 3, [10, 80, 220], false, false)
  assert.equal(metrics.image, undefined)
  assert.deepEqual(metrics.report, report)
})
