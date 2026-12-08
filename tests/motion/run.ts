/** Browser-level motion acceptance: sample actual composited frames, not CSS strings alone. */
import assert from "node:assert/strict"
import type { AddressInfo } from "node:net"
import { chromium, type Page } from "playwright-core"
import { preview } from "vite"

const server = await preview({ preview: { host: "127.0.0.1", port: 0 }, logLevel: "error" })
const base = `http://127.0.0.1:${(server.httpServer.address() as AddressInfo).port}`
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/usr/bin/chromium",
  headless: true,
})
const scope = (page: Page) => page.locator(".stage-demo")
const frameCount = 45

async function sample(page: Page, selector: string, trigger: () => Promise<unknown>) {
  // Begin capturing before the action and preserve exactly the presented transform state.
  const sampled = page.evaluate(
    async ({ selector, frameCount }) => {
      const frames: string[] = []
      for (let i = 0; i < frameCount; i++) {
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
        const values = [...document.querySelectorAll<HTMLElement>(selector)].map((el) => {
          const style = getComputedStyle(el)
          return [style.transform, style.translate, style.rotate, style.scale, style.opacity]
        })
        frames.push(JSON.stringify(values))
      }
      return frames
    },
    { selector, frameCount },
  )
  await trigger()
  return new Set(await sampled).size
}

const cases: { name: string; selector: string; trigger: (page: Page) => Promise<unknown> }[] = [
  {
    name: "scroll-reveal",
    selector: '[data-slot="scroll-reveal-content"]',
    trigger: (page) =>
      scope(page)
        .locator('[data-slot="scroll-reveal-viewport"]')
        .evaluate((el) => el.scrollTo({ top: 500, behavior: "smooth" })),
  },
  {
    name: "scroll-scene",
    selector: "[data-sd-scene]",
    trigger: (page) =>
      scope(page)
        .locator("[data-sd-scene-scroller]")
        .evaluate((el) => el.scrollTo({ top: 500, behavior: "smooth" })),
  },
  {
    name: "kinetic-headline",
    selector: "[data-sd-kinetic-phrase] [data-sd-kinetic-unit]",
    trigger: (page) => scope(page).getByRole("button", { name: "Next phrase" }).click(),
  },
  {
    name: "rolling-text",
    selector: "[data-sd-rolling-track]",
    trigger: (page) => scope(page).getByRole("button", { name: "Next phrase" }).click(),
  },
  {
    name: "text-scramble",
    selector: "[data-sd-scramble-track]",
    trigger: (page) => scope(page).getByRole("button", { name: "Next phrase" }).click(),
  },
  {
    name: "text-morph",
    selector: "[data-sd-morph-char]",
    trigger: (page) => scope(page).getByRole("button", { name: "Signed" }).click(),
  },
  {
    name: "status-page",
    selector: "[data-sp-bars]",
    trigger: (page) => scope(page).getByRole("radio", { name: "90 days" }).click(),
  },
]

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: "no-preference" })
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  for (const entry of cases) {
    await page.goto(`${base}/blocks/${entry.name}`)
    const visual = scope(page).locator(entry.selector)
    await visual.first().waitFor()
    await scope(page).scrollIntoViewIfNeeded()
    const frames = await sample(page, `.stage-demo ${entry.selector}`, () => entry.trigger(page))
    assert.ok(frames > 5, `${entry.name}: expected distinct visible animation frames, got ${frames}`)
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.waitForTimeout(250)
    const reduced = await visual.evaluateAll((elements) =>
      elements.every((el) => {
        const s = getComputedStyle(el)
        return (
          s.transform === "none" &&
          s.translate === "none" &&
          s.rotate === "none" &&
          (s.scale === "none" || s.scale === "1")
        )
      }),
    )
    assert.ok(reduced, `${entry.name}: dimensional movement survived reduced motion`)
    await page.emulateMedia({ reducedMotion: "no-preference" })
    console.log(`✓ ${entry.name}: ${frames} distinct frames, reduced-motion depth removed`)
  }

  // Shared characters must travel, not merely fade a replacement word in.
  await page.goto(`${base}/blocks/text-morph`)
  const sharedChar = scope(page).locator("[data-sd-morph-char]").filter({ hasText: /^e$/ })
  await sharedChar.waitFor()
  const beforeChar = await sharedChar.elementHandle()
  await page.evaluate(async () => {
    await Promise.allSettled(
      document
        .querySelector(".stage-demo")!
        .getAnimations({ subtree: true })
        .map((animation) => animation.finished),
    )
  })
  const sharedFrames = await sample(page, `.stage-demo [data-sd-morph-char='["e",0]']`, async () => {
    await scope(page).getByRole("button", { name: "Signed" }).click()
  })
  assert.ok(sharedFrames > 5, "Morph must animate the shared tracks")
  assert.ok(
    await sharedChar.evaluate((node, before) => node === before, beforeChar),
    "Shared characters must retain their DOM nodes",
  )
  await scope(page).locator("[data-sd-morph-exit]").first().waitFor({ state: "detached" })
  await beforeChar?.dispose()

  await page.goto(`${base}/blocks/trip-itinerary`)
  const stopRows = scope(page).locator("[data-stop-id]")
  await stopRows.first().waitFor()
  const initialOrder = await stopRows.evaluateAll((rows) => rows.map((row) => row.getAttribute("data-stop-id")))
  const reorderFrames = await sample(page, ".stage-demo [data-stop-id]", () =>
    page.evaluate(async () => {
      const stage = document.querySelector(".stage-demo")!
      const move = () =>
        [...stage.querySelectorAll<HTMLButtonElement>("button")].find(
          (button) => /Move .* later/.test(button.getAttribute("aria-label") ?? "") && !button.disabled,
        )
      move()?.click()
      for (let i = 0; i < 5; i++) await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
      // Reverse before the first spring has settled.
      move()?.click()
    }),
  )
  assert.ok(reorderFrames > 5, "Interrupted list reorder did not animate from the current frame")
  assert.deepEqual(
    await stopRows.evaluateAll((rows) => rows.map((row) => row.getAttribute("data-stop-id"))),
    initialOrder,
  )
  console.log(`✓ interrupted list reorder: ${reorderFrames} distinct frames, final order retained`)

  await page.goto(`${base}/blocks`)
  await page.getByRole("button", { name: "Index", exact: true }).click()
  const indicator = page.locator(".blocks-filter-indicator")
  await indicator.waitFor()
  const frames = await sample(page, ".blocks-filter-indicator", async () => {
    await page.getByRole("button", { name: /^Motion & Presentation/ }).click()
    // Interrupt the trip with another category. The indicator starts at its current visual rect.
    await page.getByRole("button", { name: /^Commerce/ }).click()
  })
  assert.ok(frames > 5, "Catalog indicator did not glide between category choices")
  const properties = await indicator.evaluate((el) => getComputedStyle(el).transitionProperty)
  assert.equal(properties, "transform, opacity")
  const final = await page.evaluate(() => {
    const active = document.querySelector(".blocks-category-filters [aria-pressed='true']")!.getBoundingClientRect()
    const marker = document.querySelector(".blocks-filter-indicator")!.getBoundingClientRect()
    return [active.x - marker.x, active.y - marker.y, active.width - marker.width, active.height - marker.height]
  })
  assert.ok(
    final.every((delta) => Math.abs(delta) < 1.5),
    "Interrupted indicator must settle on the final category",
  )
  console.log(`✓ catalog indicator: ${frames} distinct frames, transform-only continuity`)

  // The home showcase is opt-in, single-shot and interruptible. In reduced
  // motion it uses the same live bridge without an automatic spatial intro.
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto(`${base}/`)
  await page.locator(".home-window").waitFor()
  await page.waitForFunction(() => document.fonts.status === "loaded")
  const homeState = () =>
    page.evaluate(() => {
      const controls = window.sodiumAgent!.snapshot()
      return {
        region: controls.find((e) => e.label === "Region")?.value,
        previews: controls.find((e) => e.label === "Preview deploys")?.checked,
        key: controls.find((e) => e.label === "API key")?.value,
      }
    })
  await page.waitForTimeout(700)
  assert.deepEqual(await homeState(), { region: "eu-central", previews: false, key: "[redacted]" })
  assert.equal(await page.locator(".win-call").count(), 0, "No agent calls before an explicit run")
  const configure = page.getByRole("button", { name: "Configure", exact: true })
  const before = await configure.boundingBox()
  await configure.click()
  await page.getByText("Settings saved.", { exact: true }).waitFor()
  assert.deepEqual(await homeState(), { region: "ap-south", previews: true, key: "[redacted]" })
  const after = await configure.boundingBox()
  assert.ok(
    before && after && Math.abs(before.x - after.x) < 1 && Math.abs(before.y - after.y) < 1,
    "Scenario controls must stay anchored",
  )
  await page.getByRole("button", { name: "Approval", exact: true }).click()
  await page.getByText("Requires confirmation", { exact: true }).waitFor()
  await page.getByRole("button", { name: "Secret", exact: true }).click()
  await page.getByText("API key: hidden", { exact: true }).waitFor()
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  assert.deepEqual(errors, [])
  console.log("✓ homepage: opt-in agent run, confirmation guard, redaction, stable mobile targets and reduced motion")
} finally {
  await browser.close()
  await new Promise<void>((resolve) => server.httpServer.close(() => resolve()))
}
