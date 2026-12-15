import assert from "node:assert/strict"
import { test } from "node:test"
import { createCanvas } from "@napi-rs/canvas"
import { composite, contrastRatio, parseColor, requiredContrast } from "../../src/page/accessibility.ts"

test("computed RGB and sRGB colors preserve fractional alpha", () => {
  assert.deepEqual(parseColor("rgb(10, 20, 30)"), [10, 20, 30, 1])
  assert.deepEqual(parseColor("rgba(20, 50, 90, 0.25)"), [20, 50, 90, 0.25])
  assert.deepEqual(parseColor("rgb(1 2 3 / .5)"), [1, 2, 3, 0.5])
  assert.deepEqual(parseColor("color(srgb 1 0.5 0 / 0.125)"), [255, 127.5, 0, 0.125])
})

test("canvas resolves modern colors without reusing a previous fill for invalid colors", () => {
  const ctx = createCanvas(1, 1).getContext("2d")
  assert.deepEqual(parseColor("oklch(0.5 0 0)", ctx), [99, 99, 99, 1])
  assert.deepEqual(parseColor("color-mix(in srgb, red, blue)", ctx), [128, 0, 128, 1])
  assert.equal(parseColor("not-a-color", ctx), null)
  assert.deepEqual(parseColor("lab(100% 0 0)", ctx), [255, 255, 255, 1])
  assert.deepEqual(parseColor("transparent", ctx), [0, 0, 0, 0])
})

test("translucent layers composite from text to canvas, including group opacity", () => {
  const mixed = composite([255, 0, 0, 0.5], [0, 0, 255, 0.5])
  assert.deepEqual(mixed, [170, 0, 85, 0.75])
  assert.deepEqual(composite(mixed, [255, 255, 255, 1]), [191.25, 63.75, 127.5, 1])
  assert.deepEqual(composite([0, 0, 0, 0.5], [255, 255, 255, 1], 0.5), [127.5, 127.5, 127.5, 0.5])
  assert.deepEqual(composite([10, 20, 30, 0], [100, 20, 60, 0]), [0, 0, 0, 0])
})

test("WCAG AA compares unrounded luminance and lowers the threshold only for large text", () => {
  const white = parseColor("rgb(255, 255, 255)")!
  const black = parseColor("rgb(0, 0, 0)")!
  const gray = parseColor("rgb(119, 119, 119)")!
  assert.equal(contrastRatio(black, white), 21)
  assert.equal(contrastRatio(white, white), 1)
  assert.equal(contrastRatio(white, gray), contrastRatio(gray, white))
  assert.equal(contrastRatio(gray, white).toFixed(2), "4.48")
  assert.equal(requiredContrast(23.99, 699), 4.5)
  assert.equal(requiredContrast(18.65, 700), 4.5)
  assert.equal(requiredContrast(18.66, 700), 3)
  assert.equal(requiredContrast(24, 400), 3)
})
