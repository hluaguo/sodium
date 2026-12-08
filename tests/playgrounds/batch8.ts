/** Targeted spatial-block regression checks. Run after pnpm build: node tests/playgrounds/batch8.ts */
import assert from "node:assert/strict"
import { mkdir } from "node:fs/promises"
import type { AddressInfo } from "node:net"
import { chromium } from "playwright-core"
import { preview } from "vite"
import { getItem } from "../../registry/registry.ts"
const names = ["marquee", "image-compare", "scroll-progress", "bento-showcase", "interactive-accordion-gallery"]
const server = await preview({ preview: { host: "127.0.0.1", port: 0 }, logLevel: "error" })
const base = `http://127.0.0.1:${(server.httpServer.address() as AddressInfo).port}`
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/usr/bin/chromium",
  headless: true,
})
try {
  const page = await browser.newPage({ reducedMotion: "reduce", viewport: { width: 1280, height: 900 } })
  const errors: string[] = []
  page.on("pageerror", (e) => errors.push(e.message))
  page.on("console", (m) => {
    if (m.type() === "error" && !m.text().startsWith("Failed to load resource")) errors.push(m.text())
  })
  await mkdir("tests/results/batch8", { recursive: true })
  for (const name of names) {
    await page.goto(base + "/blocks/" + name)
    const stage = page.locator(".stage-demo")
    await stage.locator(`[data-slot="${name}"]`).waitFor()
    const snapshot = await page.evaluate(() => window.sodiumAgent!.snapshot().filter((e) => !e.offPage))
    console.log(name, JSON.stringify(snapshot))
    for (const width of [1280, 390, 320])
      for (const theme of ["light", "dark"]) {
        await page.setViewportSize({ width, height: 900 })
        await page.evaluate((theme) => {
          document.documentElement.dataset.theme = theme
        }, theme)
        await page.evaluate(() => document.fonts.ready)
        const dimensions = await stage.evaluate((el) => ({
          stage: el.clientWidth,
          content: el.scrollWidth,
          page: document.documentElement.scrollWidth,
          viewport: innerWidth,
        }))
        assert.ok(
          dimensions.content <= dimensions.stage + 1 && dimensions.page <= dimensions.viewport,
          name + JSON.stringify(dimensions),
        )
        await stage.screenshot({ path: `tests/results/batch8/${name}-${width}-${theme}.png`, animations: "disabled" })
      }
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.emulateMedia({ reducedMotion: "no-preference" })
    for (const control of await stage.locator("button").all()) {
      await control.scrollIntoViewIfNeeded()
      const before = await control.boundingBox()
      if (!before) continue
      await control.hover()
      const frames = await control.evaluate(async (el) => {
        const out: number[][] = []
        for (let i = 0; i < 8; i++) {
          await new Promise<void>((r) => requestAnimationFrame(() => r()))
          const b = el.getBoundingClientRect()
          out.push([b.x, b.y, b.width, b.height])
        }
        return out
      })
      for (const f of frames)
        assert.ok(
          f.every((v, i) => Math.abs(v - [before.x, before.y, before.width, before.height][i]) < 1),
          name + " hover shifted " + (await control.innerText()),
        )
    }
    await page.emulateMedia({ reducedMotion: "reduce" })
    const before = await stage.innerHTML()
    const steps = getItem(name)!.block!.steps
    const result = await page.evaluate((steps) => window.sodiumAgent!.act({ steps }), steps)
    assert.ok(result.ok, name + ": " + JSON.stringify(result))
    await page.waitForTimeout(250)
    assert.notEqual(await stage.innerHTML(), before, name + " steps did not change demo")
    if (name === "marquee") {
      assert.equal(await stage.locator('[data-slot="marquee"]').getAttribute("data-paused"), "")
      assert.equal(await stage.locator('[data-slot="marquee"]').getAttribute("data-speed"), "fast")
      assert.equal(await stage.locator('[data-slot="marquee"]').getAttribute("data-direction"), "reverse")
      const track = stage.locator("[data-sd-marquee-track]")
      assert.equal(await track.evaluate((el) => getComputedStyle(el).animationName), "none")
      await page.emulateMedia({ reducedMotion: "no-preference" })
      await stage.getByRole("button", { name: "Resume" }).click()
      await page.evaluate(() => {
        ;(document.activeElement as HTMLElement)?.blur()
      })
      await page.mouse.move(0, 0)
      const start = await track.evaluate((el) => getComputedStyle(el).transform)
      await page.waitForTimeout(150)
      assert.notEqual(await track.evaluate((el) => getComputedStyle(el).transform), start)
      await stage.locator("[data-sd-marquee-window]").hover()
      assert.equal(await track.evaluate((el) => getComputedStyle(el).animationPlayState), "paused")
    }
    if (name === "image-compare") {
      const thumb = stage.getByRole("slider", { name: "Comparison position" })
      await thumb.focus()
      await thumb.press("ArrowLeft")
      assert.equal(await stage.locator("[data-sd-image-compare-value]").textContent(), "74%")
      const rect = (await stage.locator("[data-sd-image-compare-stage]").boundingBox())!
      await page.mouse.move(rect.x + rect.width * 0.74, rect.y + rect.height / 2)
      await page.mouse.down()
      await page.mouse.move(rect.x + rect.width * 0.35, rect.y + rect.height / 2, { steps: 8 })
      await page.mouse.up()
      const value = Number((await stage.locator("[data-sd-image-compare-value]").textContent())?.replace("%", ""))
      assert.ok(Math.abs(value - 35) <= 2, "pointer drag: " + value)
    }
    if (name === "scroll-progress") {
      assert.equal(await stage.locator("[data-sd-scroll-progress-current]").textContent(), "Contrast")
      await page.emulateMedia({ reducedMotion: "no-preference" })
      await stage.getByRole("button", { name: "Jump to Resolution" }).click()
      await page.waitForFunction(
        () => document.querySelector(".stage-demo [data-sd-scroll-progress-value]")?.textContent === "100%",
      )
      assert.equal(await stage.locator("[data-sd-scroll-progress-current]").textContent(), "Resolution")
    }
    if (name === "bento-showcase") {
      assert.equal(await stage.locator("[data-sd-bento-metric]").textContent(), "136")
      assert.equal(await stage.locator('[data-slot="bento-showcase"]').getAttribute("data-density"), "compact")
      assert.equal(await stage.getByRole("switch", { name: "Sync" }).getAttribute("aria-checked"), "true")
      assert.equal(await stage.getByRole("button", { name: "Inspect Geometry" }).getAttribute("aria-pressed"), "true")
      await stage.getByRole("button", { name: "Key ↵" }).click()
      assert.equal(await stage.locator("[data-sd-bento-key]").textContent(), "Last key · ↵")
      await stage.getByRole("button", { name: "Change shape" }).click()
      assert.equal(await stage.locator("[data-sd-bento-art]").getAttribute("data-shape"), "circle")
    }
    if (name === "interactive-accordion-gallery") {
      const orbit = stage.getByRole("button", { name: "Orbit" })
      assert.equal(await orbit.getAttribute("aria-expanded"), "true")
      await orbit.focus()
      await orbit.press("ArrowRight")
      const lattice = stage.getByRole("button", { name: "Lattice" })
      assert.equal(await lattice.getAttribute("aria-expanded"), "true")
      assert.equal(await lattice.evaluate((el) => el === document.activeElement), true)
      await lattice.press("End")
      assert.equal(await stage.getByRole("button", { name: "Aperture" }).getAttribute("aria-expanded"), "true")
    }
    await page.emulateMedia({ reducedMotion: "reduce" })
    assert.deepEqual(errors, [])
    console.log("PASS", name)
  }
} finally {
  await browser.close()
  await new Promise<void>((r) => server.httpServer.close(() => r()))
}
