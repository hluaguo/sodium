import assert from "node:assert/strict"
import { test } from "node:test"
import { routeEntryKeys, routeFiles } from "../scripts/route-entries.ts"
import { pageMeta, sitePaths, structuredData } from "../site/lib/seo.ts"
import { works, workHref } from "../site/playground/works.ts"
import { limits, readWindow, shareWindow, sleepModes, windowState } from "../site/playground/rain-window/state.ts"

test("Playground links point to canonical, prerendered scenes", () => {
  const paths = new Set(sitePaths())
  const index = pageMeta("/playground")!
  const [page] = JSON.parse(structuredData(index))["@graph"]
  assert.equal(page.mainEntity.numberOfItems, works.length)
  for (const work of works) {
    const url = workHref(work)
    assert.ok(paths.has(url))
    assert.equal(pageMeta(url + "/")?.work, work)
  }
  assert.equal(pageMeta("/playground/unknown"), undefined)
})

test("Playground prerendering preloads the gallery and only the requested scene", () => {
  const gallery = "site/pages/playground.tsx"
  assert.deepEqual(routeEntryKeys(pageMeta("/playground")!), [gallery])
  for (const work of works) {
    const keys = routeEntryKeys(pageMeta(workHref(work))!)
    assert.deepEqual(keys, [gallery, `site/playground/${work.slug}/index.tsx`])
    for (const key of keys) assert.ok(routeFiles.has(key), key)
  }
})

test("Rain Window preserves the cat between thresholds, including across shares", () => {
  for (const mode of sleepModes) {
    const { wake, sleep } = limits[mode]
    assert.equal(windowState(wake, mode, false).awake, true)
    assert.equal(windowState(sleep, mode, true).awake, false)
    for (const awake of [false, true]) {
      for (let open = 0; open <= 100; open++) {
        const state = windowState(open, mode, awake)
        if (open > sleep && open < wake) assert.equal(state.awake, awake)
        assert.deepEqual(readWindow(shareWindow(state)), state)
      }
    }
  }
  assert.deepEqual(readWindow(new URLSearchParams("open=-5&sleep=tired&cat=other")), windowState(70, "Original", false))
  assert.equal(readWindow(new URLSearchParams("open=0&cat=awake")).awake, false)
  assert.equal(readWindow(new URLSearchParams("open=100&cat=asleep")).awake, true)
})
