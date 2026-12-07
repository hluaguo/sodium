/** Browser acceptance for interactive card surfaces and carousel motion. */
import assert from "node:assert/strict"
import type { AddressInfo } from "node:net"
import { mkdir } from "node:fs/promises"
import { chromium, type Page } from "playwright-core"
import { preview } from "vite"
import { getItem } from "../../registry/registry.ts"

const server = await preview({ preview: { host: "127.0.0.1", port: 0 }, logLevel: "error" })
const base = `http://127.0.0.1:${(server.httpServer.address() as AddressInfo).port}`
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? "/usr/bin/chromium", headless: true })
const stage = (page: Page) => page.locator(".stage-demo")
const cases = [
  { name: "card-deck", selector: "[data-deck-card]", control: "Next card" },
  { name: "tilt-card", selector: "[data-tilt-plane]", control: "Inspect right" },
  { name: "morph-card", selector: "[data-morph-plane]", control: "Open Orbit" },
  { name: "flip-card", selector: "[data-flip-plane]", control: "Flip plate" },
  { name: "tactile-carousel", selector: "[data-tactile-plate]", control: "Next slide" },
]
const output = "tests/results/card-surfaces"
await mkdir(output, { recursive: true })

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" })
  const errors: string[] = []
  page.on("pageerror", error => errors.push(error.message))
  page.on("console", message => {
    if (message.type() === "error" && !message.text().startsWith("Failed to load resource")) errors.push(message.text())
  })
  for (const { name, selector, control } of cases) {
    await page.goto(`${base}/blocks/${name}`)
    const visual = stage(page).locator(selector)
    await visual.first().waitFor()
    for (const width of [1280, 390, 320]) {
      await page.setViewportSize({ width, height: 900 })
      await page.evaluate(theme => { document.documentElement.dataset.theme = theme }, width === 390 ? "dark" : "light")
      await page.evaluate(() => document.fonts.ready)
      const size = await stage(page).evaluate(el => ({
        stage: el.clientWidth, content: el.scrollWidth, page: document.documentElement.scrollWidth, width: innerWidth,
      }))
      assert.ok(size.content <= size.stage + 1 && size.page <= width, `${name}: overflow at ${width}: ${JSON.stringify(size)}`)
      await stage(page).screenshot({ path: `${output}/${name}-${width}.png`, animations: "disabled" })
    }

    await page.setViewportSize({ width: 1280, height: 900 })
    await page.emulateMedia({ reducedMotion: "no-preference" })
    for (const button of await stage(page).locator("button:not([disabled]):not([aria-disabled='true'])").all()) {
      if (!await button.isVisible()) continue
      await button.scrollIntoViewIfNeeded()
      const before = await button.boundingBox()
      await button.hover()
      const frames = await button.evaluate(async el => {
        const frames: number[][] = []
        for (let i = 0; i < 8; i++) {
          await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
          const { x, y, width, height } = el.getBoundingClientRect()
          frames.push([x, y, width, height])
        }
        return frames
      })
      if (before) assert.ok(frames.every(frame => frame.every((v, i) => Math.abs(v - [before.x, before.y, before.width, before.height][i]) < 1)), `${name}: hover moved a hit target`)
    }
    await page.mouse.move(0, 0)
    const frames = page.evaluate(async selector => {
      const frames: string[] = []
      for (let i = 0; i < 45; i++) {
        await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
        frames.push(JSON.stringify([...document.querySelectorAll(`.stage-demo ${selector}`)].map(el => {
          const style = getComputedStyle(el)
          return [style.transform, style.opacity]
        })))
      }
      return new Set(frames).size
    }, selector)
    await stage(page).getByRole("button", { name: control, exact: true }).click()
    assert.ok(await frames > 5, `${name}: expected continuous compositor motion`)
    if (name === "morph-card") {
      const siblings = stage(page).locator("[data-morph-item][data-receded]")
      assert.equal(await siblings.count(), 3)
      assert.ok(await siblings.evaluateAll(els => els.every(el => getComputedStyle(el).opacity === "0" && getComputedStyle(el).display !== "none")), "morph-card: siblings must remain mounted and fade")
      const returning = page.evaluate(async () => {
        const frames: string[] = []
        for (let i = 0; i < 40; i++) {
          await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
          const sibling = document.querySelector('.stage-demo [data-morph-item]:not([data-recent])')!
          const plane = document.querySelector('.stage-demo [data-morph-plane="orbit"]')!
          frames.push(JSON.stringify([getComputedStyle(sibling).opacity, getComputedStyle(plane).transform]))
        }
        return new Set(frames).size
      })
      await page.keyboard.press("Escape")
      await stage(page).getByRole("button", { name: "Open Orbit" }).waitFor()
      await page.waitForFunction(() => document.activeElement?.textContent === "Open Orbit")
      assert.ok(await returning > 5, "morph-card: close should restore siblings and morph continuously")
      assert.ok(await stage(page).locator("[data-morph-item]").evaluateAll(els => els.every(el => getComputedStyle(el).opacity === "1")))
    }
    if (name === "card-deck") {
      const rect = await stage(page).locator("[data-deck-stage]").boundingBox()
      assert.ok(rect)
      await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2)
      await page.mouse.down()
      await page.mouse.move(rect.x + rect.width / 2 - 100, rect.y + rect.height / 2, { steps: 8 })
      await page.mouse.up()
      await page.waitForTimeout(400)
      assert.equal(await stage(page).locator("[data-deck-counter]").textContent(), "03 / 04")
      await stage(page).getByRole("button", { name: "Previous card" }).click()
      const returning = stage(page).locator("[data-deck-card][data-returning]")
      await returning.waitFor()
      const reverseFrames = await returning.evaluate(async el => {
        const frames = new Set<string>()
        for (let i = 0; i < 12; i++) {
          await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
          frames.add(getComputedStyle(el).transform)
        }
        return frames.size
      })
      assert.ok(reverseFrames > 5, "card-deck: previous card must glide back onto the stack")
      await returning.waitFor({ state: "detached" })
      assert.equal(await stage(page).locator("[data-deck-counter]").textContent(), "02 / 04")
      await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2)
      await page.mouse.down()
      await page.mouse.move(rect.x + rect.width / 2 + 24, rect.y + rect.height / 2, { steps: 4 })
      const active = stage(page).locator("[data-deck-card][data-active]")
      const dragged = await active.evaluate(el => getComputedStyle(el).transform)
      await page.mouse.up()
      const snapFrames = await active.evaluate(async el => {
        const frames = new Set<string>()
        for (let i = 0; i < 30; i++) {
          await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
          frames.add(getComputedStyle(el).transform)
        }
        return frames.size
      })
      assert.ok(snapFrames > 5, "card-deck: incomplete drag should spring back continuously")
      assert.notEqual(await active.evaluate(el => getComputedStyle(el).transform), dragged)
      assert.equal(await stage(page).locator("[data-deck-counter]").textContent(), "02 / 04")
    }
    if (name === "flip-card") {
      const returning = page.evaluate(async () => {
        const frames = new Set<string>()
        for (let i = 0; i < 40; i++) {
          await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
          frames.add(getComputedStyle(document.querySelector(".stage-demo [data-flip-plane]")!).transform)
        }
        return frames.size
      })
      await stage(page).getByRole("button", { name: "Flip plate" }).click()
      assert.ok(await returning > 5, "flip-card: the reverse flip should have continuous motion")
      assert.equal(await stage(page).locator("[data-flip-side]").textContent(), "01 / Front")
    }
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.waitForTimeout(250)
    assert.ok(await visual.evaluateAll(els => els.every(el => getComputedStyle(el).transform === "none")), `${name}: spatial movement survived reduced motion`)
    // Verify the registered agent actions on a fresh canonical playground.
    await page.reload()
    await visual.first().waitFor()
    const before = await stage(page).innerText()
    const result = await page.evaluate(steps => window.sodiumAgent!.act({ steps }), getItem(name)!.block!.steps)
    assert.ok(result.ok, `${name}: agent steps failed: ${JSON.stringify(result)}`)
    assert.notEqual(await stage(page).innerText(), before, `${name}: agent steps must visibly change the stage`)
    assert.deepEqual(errors, [])
    console.log(`✓ ${name}: responsive at 320/390/1280, stable hover, continuous motion, reduced motion, agent steps`)
  }
} finally {
  await browser.close()
  await new Promise<void>(resolve => server.httpServer.close(() => resolve()))
}
