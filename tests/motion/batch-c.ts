/** Responsive, hit-target, agent and bidirectional state-motion checks. */
import assert from "node:assert/strict"
import type { AddressInfo } from "node:net"
import { mkdir } from "node:fs/promises"
import { chromium, type Locator, type Page } from "playwright-core"
import { preview } from "vite"
import { getItem } from "../../registry/registry.ts"

const names = ["ai-prompt-bar", "command-palette", "shortcut-cheatsheet", "changelog-feed", "usage-slider-calculator"]
const output = "tests/results/batch-c"
await mkdir(output, { recursive: true })
const server = await preview({ preview: { host: "127.0.0.1", port: 0 }, logLevel: "error" })
const base = `http://127.0.0.1:${(server.httpServer.address() as AddressInfo).port}`
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? "/usr/bin/chromium", headless: true })

const stage = (page: Page) => page.locator(".stage-demo")
const frame = (page: Page) => page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => resolve())))
async function settle(page: Page) {
  await page.evaluate(async () => {
    await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
    await Promise.allSettled(document.getAnimations().filter(animation =>
      animation.playState === "running" && Number.isFinite(animation.effect?.getComputedTiming().endTime)
    ).map(animation => animation.finished))
  })
}
async function checkHover(page: Page, control: Locator) {
  await page.mouse.move(0, 0)
  await control.scrollIntoViewIfNeeded()
  const before = (await control.boundingBox())!
  await control.hover()
  const frames = await control.evaluate(async el => {
    const rects: number[][] = []
    for (let i = 0; i < 8; i++) {
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
      const {x, y, width, height} = el.getBoundingClientRect()
      rects.push([x, y, width, height])
    }
    return rects
  })
  for (const rect of frames) {
    assert.ok(rect.every((value, index) => Math.abs(value - [before.x, before.y, before.width, before.height][index]) < 1),
      `Hover changed control bounds: ${await control.getAttribute("aria-label") ?? await control.innerText()}`)
  }
}
async function animationFrames(locator: Locator) {
  return locator.evaluate(el => el.getAnimations({ subtree: true }).flatMap(animation =>
    animation.effect instanceof KeyframeEffect ? animation.effect.getKeyframes() : []))
}
async function assertPresence(locator: Locator) {
  const frames = await animationFrames(locator)
  assert.ok(frames.some(frame => frame.translate && frame.translate !== "0px") || frames.some(frame => frame.opacity === "0"),
    "Expected compositor animation")
}
async function checkMotion(page: Page, name: string) {
  const demo = stage(page)
  const button = (label: string) => demo.getByRole("button", { name: label, exact: true })
  if (name === "ai-prompt-bar") {
    await button("Explain").click()
    const send = button("Submit prompt")
    const box = await send.boundingBox()
    await send.click()
    const stop = button("Stop prompt")
    await stop.waitFor()
    assert.deepEqual(await stop.boundingBox(), box)
    await assertPresence(demo.locator("[data-apb-message]"))
    assert.ok((await animationFrames(demo.locator("[data-apb-dot]"))).some(frame => frame.opacity === "0.5"))
    await stop.click()
    await button("Submit prompt").waitFor()
    assert.deepEqual(await button("Submit prompt").boundingBox(), box)
    await settle(page)
    await button("Submit prompt").click()
    await button("Stop prompt").waitFor()
    await assertPresence(demo.locator("[data-apb-message]"))
    await button("Stop prompt").click()
  } else if (name === "command-palette") {
    const search = demo.getByRole("textbox", { name: "Search commands" })
    const box = await search.boundingBox()
    const pane = demo.locator("[data-cp-scene] > [data-cp-pane]")
    const active = pane.locator("[data-current]")
    async function assertReadable() {
      assert.equal(await demo.locator("[data-sd-flip-exit]").count(), 0, "No duplicate outgoing commands")
      assert.equal(await pane.evaluate(el => getComputedStyle(el).opacity), "1")
      assert.equal(await active.evaluate(el => getComputedStyle(el).opacity), "1")
      assert.deepEqual(await search.boundingBox(), box)
    }
    await button("Switch theme").click()
    await frame(page)
    assert.ok(await button("Dark theme").isVisible())
    await assertReadable()
    await button("← Back").click()
    await frame(page)
    await assertReadable()
    await search.fill("theme")
    await frame(page)
    assert.equal(await pane.locator("[data-cp-command]").count(), 1)
    assert.equal(await active.getAttribute("aria-label"), "Switch theme")
    await assertReadable()
    await search.fill("")
    await settle(page)
    await search.press("ArrowDown")
    await frame(page)
    assert.equal(await active.getAttribute("aria-label"), "Open inbox")
    assert.ok((await animationFrames(pane.locator("> [data-sd-highlight]"))).some(keyframe => keyframe.transform?.startsWith("translate3d(")), "Selection highlight glides")
    await assertReadable()
  } else if (name === "shortcut-cheatsheet") {
    await button("Editing").click()
    await frame(page)
    await assertPresence(demo.locator('[data-sc-row="save"]:not([data-sd-flip-exit] *)'))
    await settle(page)
    await button("Test Save document").click()
    assert.ok(await demo.locator("[data-sc-test][data-selected]").count())
    await button("Capture shortcut").focus()
    await page.keyboard.down("Control")
    await page.keyboard.down("s")
    assert.equal(await demo.locator("[data-sc-result] kbd[data-pressed]").count(), 2)
    await page.keyboard.up("s")
    await page.keyboard.up("Control")
    assert.equal(await demo.locator("[data-sc-result] kbd[data-pressed]").count(), 0)
    await button("All").click()
  } else if (name === "changelog-feed") {
    await button("Fixed").click()
    await frame(page)
    await assertPresence(demo.locator('[data-cl-release="2.7.1"]:not([data-sd-flip-exit] *)'))
    await settle(page)
    await button("Jump to v2.7.1").click()
    await frame(page)
    await assertPresence(demo.locator('[data-cl-release="2.7.1"]:not([data-sd-flip-exit] *)'))
  } else {
    await button("Annual").click()
    await frame(page)
    assert.ok((await animationFrames(demo.locator("[data-usc-pills]"))).some(frame => frame.transform), "Cadence indicator glides")
    await settle(page)
    await demo.getByRole("slider", { name: "Team seats" }).press("End")
    await frame(page)
    assert.ok((await animationFrames(demo.locator("[data-usc-tiers]"))).some(frame => frame.transform), "Tier indicator glides")
  }
  await settle(page)
  assert.equal(await demo.locator("[data-sd-flip-exit]").count(), 0, "Exit copies must be removed")
}

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" })
  const errors: string[] = []
  page.on("pageerror", error => errors.push(error.message))
  page.on("console", message => {
    if (message.type() === "error" && !message.text().startsWith("Failed to load resource")) errors.push(message.text())
  })
  for (const name of names) {
    await page.goto(`${base}/blocks/${name}`)
    const demo = stage(page)
    const block = demo.locator(`[data-slot="${name}"]`)
    await block.waitFor()
    for (const width of [320, 390, 1280]) {
      await page.setViewportSize({ width, height: 900 })
      for (const theme of ["light", "dark"]) {
        await page.evaluate(theme => { document.documentElement.dataset.theme = theme }, theme)
        await page.evaluate(() => document.fonts.ready)
        const size = await demo.evaluate(el => ({
          stage: el.clientWidth, content: el.scrollWidth, page: document.documentElement.scrollWidth, width: innerWidth,
        }))
        assert.ok(size.content <= size.stage + 1 && size.page <= width, `${name}: overflow at ${width}: ${JSON.stringify(size)}`)
        await demo.screenshot({ path: `${output}/${name}-${width}-${theme}.png`, animations: "disabled", style: ".topbar { position: static !important; }" })
      }
    }
    await page.evaluate(() => { document.documentElement.dataset.theme = "light" })
    await page.emulateMedia({ reducedMotion: "no-preference" })
    let controls = 0
    for (const control of await demo.locator('button:not([disabled]):not([aria-disabled="true"]),input:not([type="range"]):not([type="hidden"]),textarea,[data-slot="slider-thumb"]').all()) {
      if (!await control.isVisible()) continue
      await checkHover(page, control)
      controls++
    }
    await checkMotion(page, name)
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.getByRole("button", { name: "Reset demo", exact: true }).click()
    const steps = getItem(name)!.block!.steps
    const result = await page.evaluate(steps => window.sodiumAgent!.act({ steps }), steps)
    assert.ok(result.ok, `${name}: ${result.error?.message}`)
    await settle(page)
    console.log(`${name}: 6 layouts, ${controls} stable hover targets × 8 frames, motion and agent steps passed`)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await new Promise<void>(resolve => server.httpServer.close(() => resolve()))
}
