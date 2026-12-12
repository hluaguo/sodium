import assert from "node:assert/strict"
import { test } from "node:test"
import { nestedRadius } from "../site/lib/preview-radius.ts"

test("nested preview radii use the full edge distance and blend back to the standalone radius", () => {
  assert.equal(nestedRadius(24, 16, 9, 64), 15)
  for (const gap of [12, 17, 30]) assert.equal(nestedRadius(24, 16, gap, 64), 12)
  assert.equal(nestedRadius(24, 16, 39, 64), 14)
  assert.equal(nestedRadius(24, 8, 39, 64), 10)
  for (const gap of [48, 60]) assert.equal(nestedRadius(24, 16, gap, 64), 16)
  assert.equal(nestedRadius(24, 8, 5, 30), 15)
})
