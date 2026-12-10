/** Browser-level motion acceptance: sample actual composited frames, not CSS strings alone. */
import assert from "node:assert/strict"
import { availableParallelism } from "node:os"
import type { AddressInfo } from "node:net"
import { chromium, type Page } from "playwright-core"
import { preview } from "vite"

import { componentSelection } from "../component-selection.ts"

const { includes, shared } = componentSelection()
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
    name: "signal-field",
    selector: "[data-sd-signal-head]",
    trigger: async () => {},
  },
  {
    name: "project-index",
    selector: "[data-sd-project-art]",
    trigger: (page) =>
      scope(page)
        .getByRole("link", { name: /scroll reveal/i })
        .focus(),
  },
  {
    name: "relief-field",
    selector: '[data-sd-relief-exposure="right"]',
    trigger: (page) => scope(page).getByRole("switch", { name: "Light from right" }).click(),
  },
  {
    name: "perspective-grid",
    selector: "[data-sd-perspective-lines]",
    trigger: async () => {},
  },
  {
    name: "type-ring",
    selector: '[data-slot="type-ring-track"]',
    trigger: async () => {},
  },
  {
    name: "slat-reveal",
    selector: '[data-slot="slat-reveal-slat"]',
    trigger: (page) => scope(page).getByRole("button", { name: "Swap image" }).click(),
  },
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
    name: "text-highlight",
    selector: "[data-sd-highlight-stroke]",
    trigger: (page) => scope(page).getByRole("button", { name: "Replay highlights" }).click(),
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

async function checkSampledMotion(page: Page, entry: (typeof cases)[number]) {
  await page.goto(`${base}/blocks/${entry.name}`)
  const visual = scope(page).locator(entry.selector)
  await visual.first().waitFor({ state: "attached" })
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

async function checkProductConfigurator(page: Page) {
  await page.goto(`${base}/blocks/product-configurator`)
  const door = scope(page).getByRole("button", { name: "Bay 2 door open" })
  const doorFace = door.locator("[data-tessel-leaf]")
  await doorFace.scrollIntoViewIfNeeded()
  const swingFrames = await sample(page, '.stage-demo [data-tessel-door="1"] [data-tessel-leaf]', () =>
    doorFace.click(),
  )
  assert.ok(swingFrames > 5, "The door should turn through intermediate hinge angles")
  assert.equal(await door.getAttribute("aria-pressed"), "true")
  await doorFace.click()
  assert.equal(await door.getAttribute("aria-pressed"), "false")
  await page.emulateMedia({ reducedMotion: "reduce" })
  await door.focus()
  await page.keyboard.press("Space")
  assert.equal(await door.getAttribute("aria-pressed"), "true")
  assert.equal(await doorFace.evaluate((face) => face.getAnimations().length), 0)
  await page.emulateMedia({ reducedMotion: "no-preference" })
  console.log(`✓ product-configurator: ${swingFrames} hinge frames, clickable open door and keyboard operation`)
}

async function checkFolioTurn(page: Page) {
  await page.goto(`${base}/blocks/folio-turn`)
  const sheets = scope(page).locator('[data-slot="folio-turn-spread"]')
  const openFolio = scope(page).getByRole("button", { name: "Open folio" })
  await openFolio.focus()
  // The visibility observer enables the leaf transition after the stage scrolls into view.
  await sheets.scrollIntoViewIfNeeded()
  await scope(page).locator('[data-slot="folio-turn"]:not([data-offscreen])').waitFor({ state: "visible" })
  const folioFrames = await sample(page, '.stage-demo [data-slot="folio-turn-leaf"]', () =>
    page.keyboard.press("Space"),
  )
  assert.ok(folioFrames > 5, "The leaf must turn through intermediate angles")
  await page.emulateMedia({ reducedMotion: "reduce" })
  assert.equal(await sheets.isVisible(), false)
  assert.ok(await scope(page).locator('[data-slot="folio-turn-flat"]').isVisible())
  await page.emulateMedia({ reducedMotion: "no-preference" })
  console.log(`✓ folio-turn: ${folioFrames} hinged frames, flat print under reduced motion`)
}

async function checkComparisonTable(page: Page) {
  await page.goto(`${base}/blocks/comparison-table`)
  const table = scope(page).getByRole("table", { name: "Build benchmarks" })
  await table.getByRole("button", { name: "Cold start, Candidate: 112 ms" }).focus()
  await page.keyboard.press("ArrowDown")
  await page.keyboard.press("ArrowRight")
  await page.keyboard.press("Space")
  assert.ok(await table.getByRole("button", { name: "Peak memory, Target: 160 MB", pressed: true }).isVisible())
  assert.equal(await table.locator("button[tabindex='0']").count(), 1)
  const buildTarget = table.getByRole("button", { name: "Build time, Target: 25.0 s" })
  const buildCell = table.getByRole("cell", { name: "Build time, Target: 25.0 s", exact: true })
  await buildTarget.hover()
  const box = await buildCell.boundingBox()
  assert.ok(box)
  const activeValue = () => table.locator("[data-sd-comparison-active]").getAttribute("aria-label")
  // Traverse the button's surrounding padding, then cross into the next row's padding.
  await page.mouse.move(box.x + box.width / 2, box.y + box.height - 1)
  assert.equal(await activeValue(), "Build time, Target: 25.0 s")
  await page.mouse.move(box.x + 1, box.y + box.height + 1)
  assert.equal(await activeValue(), "Cold start, Target: 100 ms")
  for (const value of await table
    .locator("button:is([data-sd-comparison-active], [data-pressed]) [data-sd-comparison-value]")
    .all()) {
    const offsets = await value.evaluate((highlight) => {
      const range = document.createRange()
      range.selectNodeContents(highlight)
      const text = range.getBoundingClientRect()
      const fill = highlight.getBoundingClientRect()
      const cell = highlight.closest("td")!.getBoundingClientRect()
      return [
        text.x + text.width / 2 - (fill.x + fill.width / 2),
        text.y + text.height / 2 - (fill.y + fill.height / 2),
        fill.x + fill.width / 2 - (cell.x + cell.width / 2),
        fill.y + fill.height / 2 - (cell.y + cell.height / 2),
      ]
    })
    assert.ok(
      offsets.every((offset) => Math.abs(offset) <= 1),
      `Cell, highlight and text centers differ by ${offsets.join(", ")}px`,
    )
  }
  await page.mouse.move(box.x + box.width + 8, box.y + box.height + 1)
  assert.equal(await activeValue(), "Peak memory, Target: 160 MB")
  console.log("✓ comparison-table: bands track cell padding and return to the pinned keyboard selection on exit")
}

async function checkFocusGrid(page: Page) {
  await page.goto(`${base}/blocks/focus-grid`)
  const tiles = scope(page).locator("[data-sd-focus-grid]")
  const pyrite = tiles.getByRole("button", { name: "Pyrite" })
  const calcite = tiles.getByRole("button", { name: "Calcite" })
  await pyrite.hover()
  const firstBox = await pyrite.boundingBox()
  const nextBox = await calcite.boundingBox()
  assert.ok(firstBox && nextBox)
  const gapX = (firstBox.x + firstBox.width + nextBox.x) / 2
  const midY = firstBox.y + firstBox.height / 2
  const activeTile = () => tiles.locator("[data-sd-focus-active]").getAttribute("aria-label")
  await page.mouse.move(gapX, midY)
  assert.equal(await activeTile(), "Pyrite")
  await calcite.hover()
  await page.mouse.move(gapX, midY)
  assert.equal(await activeTile(), "Calcite")
  await pyrite.dispatchEvent("pointerover", { pointerType: "touch" })
  assert.equal(await activeTile(), "Calcite")
  await calcite.dispatchEvent("pointercancel", { pointerType: "pen" })
  assert.equal(await activeTile(), "Quartz")
  console.log("✓ hover collection: gutters retain the last item in both directions, touch and cancellation handled")
}

async function checkMoirePrint(page: Page) {
  // Reduced motion changes the visible print without sweeping the rings across one another.
  await page.goto(`${base}/blocks/moire-print`)
  const plates = scope(page).getByRole("switch", { name: "Separate plates" })
  const overlay = scope(page).locator("[data-sd-moire-overlay]")
  await plates.focus()
  const printFrames = await sample(page, ".stage-demo [data-sd-moire-overlay]", () => page.keyboard.press("Space"))
  assert.ok(printFrames > 5, "Plate separation must present intermediate frames")
  assert.equal(await plates.getAttribute("aria-checked"), "false")
  await page.emulateMedia({ reducedMotion: "reduce" })
  const printTransform = () => overlay.evaluate((el) => getComputedStyle(el).transform)
  const reducedTransform = await printTransform()
  await page.keyboard.press("Space")
  await page.waitForFunction(() => {
    const overlay = document.querySelector(".stage-demo [data-sd-moire-overlay]")!
    return getComputedStyle(overlay).opacity === "1" && overlay.getAnimations().length === 0
  })
  assert.equal(await printTransform(), reducedTransform)
  await page.emulateMedia({ reducedMotion: "no-preference" })
  console.log(`✓ moire-print: ${printFrames} separation frames, keyboard toggle and stationary reduced-motion plates`)
}

async function checkLens(page: Page) {
  // A lens tracks the image rather than moving the focusable hit target.
  await page.goto(`${base}/blocks/lens`)
  const lens = scope(page).locator('[data-slot="lens"]')
  await lens.waitFor()
  await lens.scrollIntoViewIfNeeded()
  const lensBox = await lens.boundingBox()
  assert.ok(lensBox)
  await page.mouse.move(lensBox.x + lensBox.width * 0.4, lensBox.y + lensBox.height * 0.5)
  await lens.focus()
  await page.keyboard.press("ArrowRight")
  await page.keyboard.press("Shift+ArrowDown")
  const lensState = await page.evaluate(() =>
    window.sodiumAgent!.snapshot().find((entry) => entry.label === "Board magnifier"),
  )
  assert.ok(lensState)
  assert.ok(lensState.visible)
  const position = lensState.position as { x: number; y: number }
  assert.ok(Math.abs(position.x - 0.44) < 0.01 && Math.abs(position.y - 0.62) < 0.01)
  assert.equal(await lens.getByRole("img").count(), 1)
  assert.deepEqual(await lens.boundingBox(), lensBox)
  await page.keyboard.press("Escape")
  assert.equal(await lens.getAttribute("data-visible"), null)
  console.log("✓ lens: pointer and keyboard position, one accessible image, stationary target")
}

async function checkBorderGlow(page: Page) {
  // Border highlights change only the ring. Trace is a finite compositor turn.
  await page.goto(`${base}/blocks/border-glow`)
  const glow = scope(page).locator('[data-slot="border-glow"]')
  await glow.waitFor()
  await glow.scrollIntoViewIfNeeded()
  const glowButton = glow.getByRole("button", { name: "Trace bridge card" })
  const glowBox = await glowButton.boundingBox()
  const glowFrames = await sample(page, ".stage-demo [data-sd-glow-trace]", () => glowButton.click())
  assert.ok(glowFrames > 5, "Border trace must present distinct frames")
  assert.deepEqual(await glowButton.boundingBox(), glowBox)
  await page.emulateMedia({ reducedMotion: "reduce" })
  const noTraceRotation = await glow
    .locator("[data-sd-glow-trace]")
    .evaluateAll((layers) =>
      layers.every((layer) => getComputedStyle(layer).display === "none" && layer.getAnimations().length === 0),
    )
  assert.ok(noTraceRotation)
  await page.emulateMedia({ reducedMotion: "no-preference" })
  console.log(`✓ border-glow: ${glowFrames} trace frames, stationary target, no reduced-motion rotation`)
}

async function checkShineText(page: Page) {
  // Both counter-translated sheen layers move together; the actual glyphs stay put.
  await page.goto(`${base}/blocks/shine-text`)
  const shine = scope(page).locator('[data-slot="shine-text"]').first()
  await shine.waitFor()
  await shine.scrollIntoViewIfNeeded()
  const shineFrames = await sample(page, ".stage-demo [data-sd-shine-band]", () =>
    scope(page).getByRole("button", { name: "Replay sheen" }).click(),
  )
  assert.ok(shineFrames > 5, "Sheen must sweep across text")
  const counterTranslation = await shine.evaluate((root) => {
    const band = root.querySelector("[data-sd-shine-band]")!
    const copy = root.querySelector("[data-sd-shine-layer]")!
    return Math.abs(
      new DOMMatrix(getComputedStyle(band).transform).m41 + new DOMMatrix(getComputedStyle(copy).transform).m41,
    )
  })
  assert.ok(counterTranslation < 0.5, "Sheen duplicate must align with the real glyphs")
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await page.waitForFunction(() => {
    const el = document.querySelector('.stage-demo [data-slot="shine-text"]')
    return (
      el?.hasAttribute("data-offscreen") && el.getAnimations({ subtree: true }).every((a) => a.playState === "paused")
    )
  })
  await page.emulateMedia({ reducedMotion: "reduce" })
  assert.equal(await shine.locator("[data-sd-shine-clip]").evaluate((el) => getComputedStyle(el).display), "none")
  await page.emulateMedia({ reducedMotion: "no-preference" })
  console.log(`✓ shine-text: ${shineFrames} transform frames, aligned glyphs, offscreen pause, plain reduced text`)
}

async function checkAurora(page: Page) {
  // An aurora moves only its visual layers, never the interactive children.
  await page.goto(`${base}/blocks/aurora`)
  const aurora = scope(page).locator('[data-slot="aurora"]')
  await aurora.waitFor()
  await aurora.scrollIntoViewIfNeeded()
  const heroButton = aurora.getByRole("button", { name: "Explore registry" })
  const heroBox = await heroButton.boundingBox()
  const auroraFrames = await sample(page, ".stage-demo [data-sd-aurora-layer]", () => Promise.resolve())
  assert.ok(auroraFrames > 5, "Aurora field must drift")
  assert.deepEqual(await heroButton.boundingBox(), heroBox)
  await scope(page).getByRole("button", { name: "Pause aurora" }).click()
  assert.ok(
    await aurora.evaluate((el) =>
      el
        .getAnimations({ subtree: true })
        .filter((a) => a instanceof CSSAnimation)
        .every((a) => a.playState === "paused"),
    ),
  )
  await page.emulateMedia({ reducedMotion: "reduce" })
  assert.ok(
    await aurora
      .locator("[data-sd-aurora-layer]")
      .evaluateAll((layers) => layers.every((layer) => layer.getAnimations().length === 0)),
  )
  await page.emulateMedia({ reducedMotion: "no-preference" })
  console.log(`✓ aurora: ${auroraFrames} transform frames, stationary target, pause and static reduced motion`)
}

async function checkTextMorph(page: Page) {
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
}

async function checkTripItinerary(page: Page) {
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
}

async function checkCatalog(page: Page) {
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
}

async function checkHome(page: Page) {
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
  console.log("✓ homepage: stable mobile hero controls, no horizontal overflow, reduced motion and no page errors")

  // The third features card describes practical agent requests without a live demo.
  const features = page.locator(".home-feature-grid")
  assert.equal(await features.locator(".home-feature-card").count(), 3)
  const mcpCard = features.locator(".home-feature-card").filter({ hasText: "Sodium MCP" })
  await mcpCard.scrollIntoViewIfNeeded()
  assert.equal(await mcpCard.getByRole("link", { name: "Sodium MCP" }).getAttribute("href"), "/docs/mcp")
  assert.equal(await mcpCard.locator(".feature-mcp-usage p").innerText(), "Let your agent truly understand motion.")
  assert.deepEqual(await mcpCard.getByRole("list", { name: "Example requests" }).locator("li").allTextContents(), [
    "“Why does the dialog jump when it opens?”",
    "“Make the drawer feel like it has weight.”",
  ])
  console.log("✓ homepage: Sodium MCP guide card and example agent requests")
}

// Navigation controls live in fixed tracks independent of the block title.
async function checkTheater(page: Page, width: number, height: number) {
  await page.emulateMedia({ reducedMotion: "reduce" })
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
        (el) => el.getBoundingClientRect().height <= innerHeight - 64 + 1,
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
  console.log(
    `✓ theater at ${width}×${height}: fixed arrow targets, viewport-fit sections, and isolated inner slider drags`,
  )
}

async function checkConnectionBeam(page: Page) {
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
}

const specializedCases = {
  "connection-beam": checkConnectionBeam,
  "product-configurator": checkProductConfigurator,
  "folio-turn": checkFolioTurn,
  "comparison-table": checkComparisonTable,
  "focus-grid": checkFocusGrid,
  "moire-print": checkMoirePrint,
  lens: checkLens,
  "border-glow": checkBorderGlow,
  "shine-text": checkShineText,
  aurora: checkAurora,
  "text-morph": checkTextMorph,
  "trip-itinerary": checkTripItinerary,
}

try {
  const sharedJobs: ((page: Page) => Promise<void>)[] = [
    (page) => checkTheater(page, 1440, 900),
    (page) => checkTheater(page, 1280, 720),
    (page) => checkTheater(page, 390, 844),
    checkHome,
    checkCatalog,
  ]
  const jobs = [
    ...(shared ? sharedJobs : []),
    ...cases.filter((entry) => includes(entry.name)).map((entry) => (page: Page) => checkSampledMotion(page, entry)),
    ...Object.entries(specializedCases)
      .filter(([name]) => includes(name))
      .map(([, check]) => check),
  ]
  const queue = jobs.values()
  const workerCount = Math.min(3, Math.max(1, Math.floor(availableParallelism() / 4)))
  await Promise.all(
    Array.from({ length: workerCount }, async () => {
      for (const check of queue) {
        const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: "no-preference" })
        const errors: string[] = []
        page.on("pageerror", (error) => errors.push(error.message))
        try {
          await check(page)
          assert.deepEqual(errors, [])
        } finally {
          await page.close()
        }
      }
    }),
  )
} finally {
  await browser.close()
  if (server) await new Promise<void>((resolve) => server.httpServer.close(() => resolve()))
}
