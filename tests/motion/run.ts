/** Browser-level motion acceptance: sample actual composited frames, not CSS strings alone. */
import assert from "node:assert/strict"
import type { AddressInfo } from "node:net"
import { chromium, type Page } from "playwright-core"
import { preview } from "vite"

const server = process.env.SODIUM_TEST_URL
  ? undefined
  : await preview({ preview: { host: "127.0.0.1", port: 0 }, logLevel: "error" })
const base = process.env.SODIUM_TEST_URL ?? `http://127.0.0.1:${(server!.httpServer.address() as AddressInfo).port}`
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

  // Mobile home controls retain their document-space positions when operated,
  // and reduced motion removes the desk's spatial choreography.
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto(`${base}/`)
  const hero = page.locator(".home-hero")
  await hero.waitFor()
  await page.waitForFunction(() => document.fonts.status === "loaded")
  // The home palette must follow both the initial system scheme and an explicit override.
  const bandBackgrounds = () =>
    page.locator(".home-band").evaluateAll((bands) => bands.map((band) => getComputedStyle(band).backgroundColor))
  for (const colorScheme of ["light", "dark"] as const) {
    await page.evaluate(() => localStorage.removeItem("sodium-theme"))
    await page.emulateMedia({ colorScheme })
    await page.reload()
    await hero.waitFor()
    const initial = await bandBackgrounds()
    const next = colorScheme === "light" ? "dark" : "light"
    await page.getByRole("button", { name: `Use ${next} theme`, exact: true }).click()
    const toggled = await bandBackgrounds()
    assert.notEqual(toggled[0], initial[0], "Toggling the theme must change the hero's computed background")
    assert.ok(
      initial.every((background, i) => background !== toggled[i]),
      "Every home band must respond to the theme",
    )
    await page.reload()
    await hero.waitFor()
    assert.deepEqual(await bandBackgrounds(), toggled, "The explicit theme must survive reload")
  }
  await page.waitForFunction(() => document.fonts.status === "loaded")
  console.log("✓ homepage: all band backgrounds follow both system themes and persisted overrides")

  const anchored = () =>
    hero
      .locator(
        '.cluster-origin, .cluster-control [data-slot="slider-control"], .cluster-control [data-slot="interactive-metric-card"], .cluster-control [data-slot="radial-menu"], .cluster-control [data-slot="stateful-button"], .cluster-control [data-slot="floating-dock"], .cluster-control [data-slot="fuse-undo-button-trigger"]',
      )
      .evaluateAll((objects) =>
        objects.map((el) => {
          const rect = el.getBoundingClientRect()
          return [rect.x + scrollX, rect.y + scrollY, rect.width, rect.height]
        }),
      )
  const before = await anchored()
  const radial = hero.getByRole("button", { name: "Workspace actions" })
  await radial.click()
  assert.equal(await radial.getAttribute("aria-expanded"), "true")
  await radial.click()
  const deploy = hero.getByRole("button", { name: "Deploy", exact: true })
  await deploy.click()
  assert.equal(await deploy.getAttribute("data-state"), "loading")
  const after = await anchored()
  assert.ok(
    before.every((rect, i) => rect.every((value, j) => Math.abs(value - after[i]![j]!) < 1)),
    "Hero controls must stay anchored in document space",
  )
  const desk = hero.locator(".hero-cluster")
  assert.equal(await desk.evaluate((el) => getComputedStyle(el).transform), "none")
  assert.equal(await desk.getAttribute("data-home-motion"), "paused")
  assert.ok(
    await hero
      .locator(".cluster-card")
      .evaluateAll((cards) => cards.every((card) => getComputedStyle(card).transform === "none")),
    "Hero cards must not move with reduced motion",
  )
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth))
  assert.deepEqual(errors, [])
  console.log("✓ homepage: stable mobile hero controls, no horizontal overflow, reduced motion and no page errors")

  // Reduced motion presents the complete MCP transcript and the fixed button.
  const mcpBand = page.locator(".home-mcp")
  await mcpBand.scrollIntoViewIfNeeded()
  const mcpSave = mcpBand.locator("#mcp-save")
  const mcpSteps = mcpBand.locator('.mcp-step[data-visible="true"]')
  const stepControls = mcpBand.getByRole("group", { name: "Transcript steps" })
  assert.equal(await mcpBand.getAttribute("data-step"), "4")
  assert.equal(await mcpSave.getAttribute("data-fixed"), "true")
  assert.equal(await mcpBand.getAttribute("data-home-motion"), "paused")
  assert.equal(await mcpSteps.count(), 5)
  assert.equal(await mcpBand.getByRole("link", { name: "Read the docs" }).getAttribute("href"), "/docs/mcp")
  assert.match(await mcpBand.locator(".mcp-call").first().innerText(), /sodium_capture/)
  assert.match(await mcpBand.locator(".mcp-call").last().innerText(), /sodium_compare/)
  assert.equal(await mcpBand.locator(".mcp-frame-item[data-finding]").count(), 1)
  assert.match(await mcpBand.locator(".mcp-finding").innerText(), /pointer leaves the target/)
  assert.match(await mcpBand.locator(".mcp-result").innerText(), /Pointer stays on target/)

  // In normal motion, the actual button moves out from under a stationary
  // pointer. Clicking the diff step fixes the very same hit target.
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.reload()
  await mcpBand.waitFor()
  await page.mouse.move(5, 5)
  await mcpBand.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }))
  await page.waitForFunction(() => document.querySelector(".home-mcp")?.getAttribute("data-step") === "1")
  await mcpBand.getByRole("button", { name: "Replay hover bug" }).click()
  assert.equal(await mcpBand.getAttribute("data-step"), "0")
  assert.equal(await mcpSave.getAttribute("data-fixed"), "false")
  assert.equal(await mcpSteps.count(), 1)
  const saveBox = (await mcpSave.boundingBox())!
  const edge = { x: saveBox.x + saveBox.width / 2, y: saveBox.y + saveBox.height * 0.9 }
  const sampleHit = () =>
    page.evaluate(async ({ x, y }) => {
      const button = document.querySelector("#mcp-save")!
      const hits = []
      for (let i = 0; i < 36; i++) {
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
        hits.push(button.contains(document.elementFromPoint(x, y)))
      }
      return hits
    }, edge)
  await page.mouse.move(edge.x, edge.y)
  const jitter = await sampleHit()
  assert.ok(
    jitter.includes(true) && jitter.includes(false),
    "A stationary pointer must enter and leave the moving button",
  )
  assert.equal(await mcpBand.getAttribute("data-step"), "0", "Hovering or focusing must pause the transcript")
  await stepControls.getByRole("button", { name: "Fix", exact: true }).click()
  assert.equal(await mcpBand.getAttribute("data-step"), "3")
  assert.equal(await mcpSave.getAttribute("data-fixed"), "true")
  assert.equal(await mcpSteps.count(), 4)
  await page.waitForFunction(() => getComputedStyle(document.querySelector("#mcp-save")!).transform === "none")
  await page.mouse.move(edge.x, edge.y)
  assert.ok((await sampleHit()).every(Boolean), "The fixed button must stay under the same pointer")
  await stepControls.getByRole("button", { name: "Fix", exact: true }).press("ArrowRight")
  assert.equal(await mcpBand.getAttribute("data-step"), "4")
  await stepControls.getByRole("button", { name: "Compare" }).press("Home")
  assert.equal(await mcpBand.getAttribute("data-step"), "0")
  assert.equal(await mcpSave.getAttribute("data-fixed"), "false")
  // With no hover/focus, the whole sequence plays once and stays on Compare.
  await page.mouse.move(5, 5)
  await stepControls.getByRole("button", { name: "Prompt" }).evaluate((button) => (button as HTMLButtonElement).blur())
  await page.waitForFunction(() => document.querySelector(".home-mcp")?.getAttribute("data-step") === "4")
  await page.waitForTimeout(2400)
  assert.equal(await mcpBand.getAttribute("data-step"), "4", "Playback must stop at the final step")
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.waitForFunction(() => document.querySelector(".home-mcp")?.getAttribute("data-step") === "4")
  assert.equal(await mcpSave.getAttribute("data-fixed"), "true")
  assert.equal(await mcpSteps.count(), 5)
  console.log(
    "✓ homepage: MCP transcript, real hover jitter, live fix, keyboard steps, replay and reduced-motion final state",
  )

  // Navigation controls live in fixed tracks independent of the block title.
  for (const [width, height] of [
    [1440, 900],
    [1280, 720],
    [390, 844],
  ] as const) {
    await page.setViewportSize({ width, height })
    await page.goto(`${base}/`)
    await page.waitForFunction(() => document.fonts.status === "loaded")
    const theater = page.locator(".home-exhibit-section")
    await theater.scrollIntoViewIfNeeded()
    const arrows = theater.locator(".theater-arrow")
    const geometry = () =>
      arrows.evaluateAll((els) =>
        els.flatMap((el) => {
          const rect = el.getBoundingClientRect()
          return [rect.x, rect.y]
        }),
      )
    const fixed = await geometry()
    for (let i = 0; i < 14; i++) {
      await arrows.nth(i < 7 ? 1 : 0).click()
      const current = await geometry()
      assert.ok(
        current.every((value, j) => Math.abs(value - fixed[j]!) < 0.5),
        "Theater arrows must not move",
      )
    }
    assert.ok(
      await page.evaluate(() =>
        Array.from(document.querySelectorAll(".home-band")).every(
          (el) =>
            el.getBoundingClientRect().height <=
            (innerHeight - 64) * (innerWidth <= 800 && el.classList.contains("home-mcp") ? 1.5 : 1) + 1,
        ),
      ),
      `All home bands fit at ${width}px`,
    )

    for (const [block, label] of [
      ["Image Compare", "Comparison position"],
      ["Media Queue", "Playback position"],
    ]) {
      await theater.getByRole("button", { name: block, exact: true }).click()
      const card = theater.locator(".theater-card[data-focused]")
      const input = card.getByRole("slider", { name: label })
      const thumb = await input.boundingBox()
      const track = await card.locator('[data-slot="slider-track"]').boundingBox()
      assert.ok(thumb && track, `${block} exposes a usable track`)
      const read = () => input.evaluate((el) => (el as HTMLInputElement).value)
      const startValue = await read()
      const transforms = () =>
        theater.locator(".theater-card").evaluateAll((els) => els.map((el) => getComputedStyle(el).transform))
      const startTransforms = await transforms()
      const startIndex = await card.getAttribute("data-index")
      await page.mouse.move(thumb.x + thumb.width / 2, thumb.y + thumb.height / 2)
      await page.mouse.down()
      await page.mouse.move(track.x + track.width - 3, thumb.y + thumb.height / 2, { steps: 18 })
      await page.mouse.up()
      assert.notEqual(await read(), startValue, `${block} drag changes its value`)
      assert.equal(await card.getAttribute("data-index"), startIndex)
      assert.deepEqual(await transforms(), startTransforms, `${block} drag must not move the carousel`)
    }
  }
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.goto(`${base}/blocks/connection-beam`)
  const beam = scope(page).locator('[data-slot="connection-beam"]').first()
  await beam.waitFor()
  for (const direction of ["Forward", "Reverse"]) {
    await beam.getByRole("button", { name: direction, exact: true }).click()
    const errors = await beam.evaluate((root) => {
      const marker = root.querySelector<SVGPathElement>("[data-sd-beam-marker]")!
      const path = marker.parentElement!.querySelector<SVGPathElement>("path")!
      const svg = marker.ownerSVGElement!
      const animation = marker.getAnimations()[0]!
      animation.pause()
      const duration = Number(animation.effect!.getTiming().duration)
      const length = path.getTotalLength()
      return [0.15, 0.35, 0.5, 0.65, 0.85].map((phase) => {
        animation.currentTime = duration * phase
        const distance = (Number.parseFloat(getComputedStyle(marker).offsetDistance) / 100) * length
        const before = path.getPointAtLength(Math.max(0, distance - 0.05))
        const after = path.getPointAtLength(Math.min(length, distance + 0.05))
        const expected =
          (Math.atan2(after.y - before.y, after.x - before.x) * 180) / Math.PI +
          (root.getAttribute("data-direction") === "reverse" ? 180 : 0)
        // Compare the marker in the path's coordinate space, removing the SVG's
        // possibly nonuniform viewBox scaling.
        const matrix = svg.getScreenCTM()!.inverse().multiply(marker.getScreenCTM()!)
        const actual = (Math.atan2(matrix.b, matrix.a) * 180) / Math.PI
        return Math.abs(((actual - expected + 540) % 360) - 180)
      })
    })
    assert.ok(
      errors.every((error) => error < 3),
      `${direction} beam tangent exceeded tolerance: ${errors.join(", ")}`,
    )
  }
  console.log("✓ connection beam: markers track the Bézier tangent in both directions")
  assert.deepEqual(errors, [])
  console.log("✓ theater: fixed arrow targets, viewport-fit sections, and isolated inner slider drags")
} finally {
  await browser.close()
  if (server) await new Promise<void>((resolve) => server.httpServer.close(() => resolve()))
}
