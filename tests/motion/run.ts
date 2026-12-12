import { itemHref, getItem } from "../../sodium/registry/registry.ts"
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
  await page.goto(base + itemHref(getItem(entry.name)!))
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

async function checkMosaicReveal(page: Page) {
  await page.goto(`${base}/blocks/mosaic-reveal`)
  const demo = scope(page)
  const mosaic = demo.locator('[data-slot="mosaic-reveal"]')
  const stage = mosaic.locator('[data-slot="mosaic-reveal-stage"]')
  const image = mosaic.locator('[data-slot="mosaic-reveal-image"]')
  const tiles = mosaic.locator('[data-slot="mosaic-reveal-tile"]')
  const toggle = demo.getByRole("button", { name: "Reveal image" })
  await toggle.waitFor()
  await demo.scrollIntoViewIfNeeded()
  await page.evaluate(() => document.fonts.ready)
  await page.waitForFunction(() => {
    const image = document.querySelector<HTMLImageElement>('.stage-demo [data-slot="mosaic-reveal-image"]')
    return image?.complete && image.naturalWidth > 0
  })
  assert.equal(await mosaic.getAttribute("data-state"), "loading", "The external loading gate must hold a loaded image")
  assert.equal(await image.getAttribute("aria-hidden"), "true")
  assert.equal(await tiles.count(), 96)
  const stageBox = await stage.boundingBox()
  const toggleBox = await toggle.boundingBox()
  const imageNode = await image.elementHandle()
  const frames = await sample(page, '.stage-demo [data-slot="mosaic-reveal-tile"]', () => toggle.press("Space"))
  assert.ok(frames > 5, `The mosaic should dissolve through intermediate tiles, got ${frames} frames`)
  assert.equal(await mosaic.getAttribute("data-state"), "ready")
  assert.equal(await image.getAttribute("aria-hidden"), null)
  const settled = () =>
    page.waitForFunction(() => {
      const root = document.querySelector('.stage-demo [data-slot="mosaic-reveal"]')
      const tiles = [...(root?.querySelectorAll('[data-slot="mosaic-reveal-tile"]') ?? [])]
      return (
        root?.getAttribute("data-state") === "ready" &&
        tiles.length > 0 &&
        tiles.every((tile) => getComputedStyle(tile).opacity === "0") &&
        root.getAnimations({ subtree: true }).length === 0
      )
    })
  await settled()
  assert.deepEqual(await stage.boundingBox(), stageBox, "The image space must remain stationary")
  assert.deepEqual(await toggle.boundingBox(), toggleBox, "The reveal control must not resize")
  assert.equal(await mosaic.getByRole("img").count(), 1)
  await toggle.press("Space")
  assert.equal(await mosaic.getAttribute("data-state"), "loading")
  assert.ok(
    await image.evaluate((element, previous) => element === previous, imageNode),
    "Resetting the mosaic must not remount/refetch the image",
  )
  await page.emulateMedia({ reducedMotion: "reduce" })
  await toggle.press("Space")
  assert.ok(
    await tiles.evaluateAll((nodes) =>
      nodes.every((tile) => {
        const style = getComputedStyle(tile)
        return style.scale === "none" && style.transform === "none" && style.transitionDelay === "0s"
      }),
    ),
    "Reduced motion must remove tile movement and stagger",
  )
  await settled()
  assert.deepEqual(await stage.boundingBox(), stageBox)
  assert.deepEqual(await toggle.boundingBox(), toggleBox)
  console.log(`✓ mosaic-reveal: ${frames} tile frames, real loaded image, fixed stage/control, finite reduced fade`)
}

async function checkFeedbackRoadmapMotion(page: Page) {
  await page.goto(`${base}/blocks/feedback-roadmap`)
  const demo = scope(page)
  const rows = demo.locator('[data-slot="feedback-roadmap-request"]')
  const vote = demo.getByRole("button", { name: "Vote for Export activity to CSV", exact: true })
  await vote.focus()
  await demo.scrollIntoViewIfNeeded()
  await page.evaluate(() => document.fonts.ready)
  const before = await vote.boundingBox()
  const node = await vote.elementHandle()
  await vote.hover()
  assert.deepEqual(await vote.boundingBox(), before, "Hover cannot move the vote target")
  await page.mouse.move(0, 0)
  const frames = await sample(page, '.stage-demo [data-slot="feedback-roadmap-request"]', () => vote.press("Space"))
  assert.ok(frames > 5, `A ranking change should use composited reordering, got ${frames} frames`)
  assert.equal(await rows.first().getAttribute("data-id"), "csv")
  assert.equal(await vote.getAttribute("aria-pressed"), "true")
  assert.ok(await vote.evaluate((el, original) => el === original, node))
  await page.waitForFunction(
    () => document.activeElement?.getAttribute("aria-label") === "Vote for Export activity to CSV",
  )
  await page.emulateMedia({ reducedMotion: "reduce" })
  await vote.press("Enter")
  assert.equal(await rows.first().getAttribute("data-id"), "views")
  assert.equal(await vote.getAttribute("aria-pressed"), "false")
  assert.ok(await rows.evaluateAll((items) => items.every((item) => getComputedStyle(item).transform === "none")))
  assert.ok(await vote.evaluate((el) => document.activeElement === el))
  await node?.dispose()
  console.log(
    `✓ feedback-roadmap: ${frames} FLIP reorder frames, stable vote target, keyboard focus and reduced motion`,
  )
}

async function checkFlickerArtwork(page: Page) {
  await page.goto(`${base}/blocks/flicker-grid`)
  const variant = page.locator("#variant-halftone-artwork")
  await variant.locator(".variant-preview-toggle").click()
  const field = variant.locator('[data-slot="flicker-grid"]')
  const canvas = field.locator("canvas")
  const pause = field.getByRole("button", { name: "Pause halftone" })
  const pulse = field.getByRole("button", { name: "Pulse halftone" })
  await field.scrollIntoViewIfNeeded()
  await field.locator("canvas").waitFor()
  await field.waitFor({ state: "visible" })
  await page.evaluate(() => document.fonts.ready)
  await page.waitForFunction(() => {
    const panel = document.querySelector("#variant-halftone-artwork .variant-preview-panel")
    const field = panel?.querySelector('[data-slot="flicker-grid"]')
    return (
      panel &&
      field &&
      panel.getBoundingClientRect().height >= field.getBoundingClientRect().height &&
      !panel.hasAttribute("data-starting-style") &&
      panel.getAnimations().every((animation) => animation.playState !== "running")
    )
  })
  await pause.press("Space")
  assert.equal(await field.getAttribute("data-paused"), "")
  await pulse.focus()
  const stageGeometry = () =>
    field.evaluate((el) => {
      const box = el.getBoundingClientRect()
      const container = el.closest("#variant-halftone-artwork")!.getBoundingClientRect()
      return [box.x - container.x, box.y - container.y, box.width, box.height]
    })
  const pulseGeometry = () =>
    pulse.evaluate((el) => {
      const box = el.getBoundingClientRect()
      const container = el.closest('[data-slot="flicker-grid"]')!.getBoundingClientRect()
      return [box.x - container.x, box.y - container.y, box.width, box.height]
    })
  const stageBox = await stageGeometry()
  const pulseBox = await pulseGeometry()
  const capture = canvas.evaluate(async (element) => {
    const canvas = element as HTMLCanvasElement
    const ctx = canvas.getContext("2d")!
    const width = canvas.width
    const height = canvas.height
    const pitch = Math.max(1, Math.round(8 * devicePixelRatio))
    const offset = Math.max(1, Math.round(2 * devicePixelRatio))
    const samples: { index: number; x: number }[] = []
    for (let y = offset; y < height; y += pitch)
      for (let x = offset; x < width; x += pitch) samples.push({ index: (y * width + x) * 4 + 3, x: x / width })
    const read = () => {
      const pixels = ctx.getImageData(0, 0, width, height).data
      return samples.map(({ index }) => pixels[index]!)
    }
    const baseline = read()
    const ink = baseline.filter((alpha) => alpha > 64).length
    const outsideInk = baseline.filter((alpha, i) => alpha > 64 && (samples[i]!.x < 0.1 || samples[i]!.x > 0.9)).length
    const frames: { hash: number; center: number | null }[] = []
    const start = performance.now()
    do {
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
      const values = read()
      let weighted = 0
      let weight = 0
      let hash = 2166136261
      values.forEach((alpha, i) => {
        hash = Math.imul(hash ^ alpha, 16777619) >>> 0
        const delta = alpha - baseline[i]!
        if (delta > 12) {
          weight += delta
          weighted += delta * samples[i]!.x
        }
      })
      frames.push({ hash, center: weight > 120 ? weighted / weight : null })
    } while (performance.now() - start < 1200)
    return { ink, outsideInk, cellCount: samples.length, frames }
  })
  await pulse.press("Space")
  const result = await capture
  assert.ok(result.ink > 20 && result.ink < result.cellCount / 2, "The mask must produce a bounded bright halftone")
  assert.equal(result.outsideInk, 0, "The field outside the artwork should stay dim")
  const changed = new Set(result.frames.map((frame) => frame.hash)).size
  assert.ok(changed > 5, `The pulse must brighten actual artwork cells; got ${changed} canvas states`)
  const centers = result.frames.flatMap((frame) => (frame.center === null ? [] : [frame.center]))
  const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length
  assert.ok(
    centers.length > 5 && mean(centers.slice(-4)) - mean(centers.slice(0, 4)) > 0.08,
    "The brightening front must travel from left to right across the masked art",
  )
  assert.deepEqual(await stageGeometry(), stageBox)
  assert.deepEqual(await pulseGeometry(), pulseBox)
  const stopped = await canvas.evaluate((el) => (el as HTMLCanvasElement).toDataURL())
  await page.waitForTimeout(200)
  assert.equal(await canvas.evaluate((el) => (el as HTMLCanvasElement).toDataURL()), stopped)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await field.getByRole("button", { name: "Play halftone" }).press("Space")
  await page.evaluate(
    () => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
  )
  const reduced = await canvas.evaluate((el) => (el as HTMLCanvasElement).toDataURL())
  await page.waitForTimeout(200)
  assert.equal(await canvas.evaluate((el) => (el as HTMLCanvasElement).toDataURL()), reduced)
  console.log(
    `✓ flicker-grid: bounded halftone mask, ${changed} directional pulse frames, pause and static reduced art`,
  )
}

async function checkTexturedProgress(page: Page) {
  await page.goto(`${base}/blocks/textured-progress`)
  const demo = scope(page)
  const slider = demo.getByRole("slider", { name: "Progress amount" })
  const bars = demo.getByRole("progressbar")
  const tracks = demo.locator('[data-slot="textured-progress-track"]')
  const layers = demo.locator("[data-sd-textured-progress-layer]")
  const heads = demo.locator(":is([data-sd-textured-progress-layer], [data-sd-textured-progress-head-motion])")
  const animationToggle = demo.getByRole("button", { name: "Animate progress heads" })
  await slider.focus()
  await demo.scrollIntoViewIfNeeded()
  await page.evaluate(() => document.fonts.ready)
  assert.equal(await bars.count(), 3)
  const checkValue = async (value: number) => {
    for (const label of ["Bands", "Grain", "Liquid"]) {
      assert.equal(await demo.getByRole("progressbar", { name: label }).getAttribute("aria-valuenow"), String(value))
    }
  }
  await checkValue(55)
  const waitForRunningHeads = () =>
    page.waitForFunction(() => {
      const roots = [...document.querySelectorAll('.stage-demo [data-slot="textured-progress"]')]
      return (
        roots.length === 3 &&
        roots.every(
          (root) =>
            !root.hasAttribute("data-offscreen") &&
            root.getAnimations({ subtree: true }).some((a) => a instanceof CSSAnimation && a.playState === "running"),
        )
      )
    })
  const checkNoLoops = async (reason: string) =>
    assert.ok(
      await heads.evaluateAll((nodes) =>
        nodes.every((el) => el.getAnimations().every((a) => !(a instanceof CSSAnimation))),
      ),
      reason,
    )
  const waitForPausedHeads = () =>
    page.waitForFunction(() => {
      const roots = [...document.querySelectorAll('.stage-demo [data-slot="textured-progress"]')]
      return (
        roots.length === 3 &&
        roots.every((root) => {
          const animations = root.getAnimations({ subtree: true }).filter((a) => a instanceof CSSAnimation)
          return (
            root.hasAttribute("data-offscreen") &&
            animations.length > 0 &&
            animations.every((a) => a.playState === "paused")
          )
        })
      )
    })
  await waitForRunningHeads()
  const idleSelectors = [
    '[data-sd-textured-progress-layer="band"]',
    '[data-sd-textured-progress-head-motion="grain"]',
    '[data-sd-textured-progress-layer^="liquid"]',
  ]
  const idleFrames = await Promise.all(
    idleSelectors.map((selector) => sample(page, `.stage-demo ${selector}`, async () => {})),
  )
  assert.ok(
    idleFrames.every((frames) => frames > 5),
    `Each head must move at a steady value: ${idleFrames.join(", ")}`,
  )
  await checkValue(55)
  const toggleBox = await animationToggle.boundingBox()
  await animationToggle.press("Space")
  assert.equal(await animationToggle.getAttribute("aria-pressed"), "false")
  await checkNoLoops("The pause control must remove all three idle loops")
  assert.deepEqual(await animationToggle.boundingBox(), toggleBox)

  const control = demo.locator('[data-slot="slider-control"]')
  const sliderBox = await control.boundingBox()
  const trackBoxes = await tracks.evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().toJSON()))
  const layerWidths = await layers.evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().width))
  for (const [preset, key] of [
    ["bands", "End"],
    ["grain", "Home"],
    ["liquid", "End"],
  ] as const) {
    const frames = await sample(
      page,
      `.stage-demo [data-slot="textured-progress"][data-preset="${preset}"] [data-sd-textured-progress-layer]`,
      () => slider.press(key),
    )
    assert.ok(frames > 5, `${preset}: expected distinct moving texture frames, got ${frames}`)
    await checkValue(key === "End" ? 100 : 0)
  }
  assert.deepEqual(await control.boundingBox(), sliderBox, "The slider hit target must stay put")
  assert.deepEqual(
    await tracks.evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().toJSON())),
    trackBoxes,
    "Progress updates must not move or resize tracks",
  )
  assert.ok(
    (await layers.evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().width))).every(
      (width, i) => Math.abs(width - layerWidths[i]) < 0.05,
    ),
    "Texture layers must translate without stretching",
  )

  await animationToggle.press("Space")
  await checkValue(100)
  assert.equal(await demo.locator('[data-slot="textured-progress"][data-animated]').count(), 0)
  await checkNoLoops("Complete bars must not loop")
  await slider.press("Home")
  await checkValue(0)
  await checkNoLoops("Empty bars must not loop")
  for (let i = 0; i < 5; i++) await slider.press("PageUp")
  await checkValue(50)
  await waitForRunningHeads()
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await waitForPausedHeads()
  await demo.scrollIntoViewIfNeeded()
  await waitForRunningHeads()

  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, value: true })
    document.dispatchEvent(new Event("visibilitychange"))
  })
  await waitForPausedHeads()
  await page.evaluate(() => {
    Reflect.deleteProperty(document, "hidden")
    document.dispatchEvent(new Event("visibilitychange"))
  })
  await waitForRunningHeads()
  await page.emulateMedia({ forcedColors: "active" })
  await checkNoLoops("Forced colors must remove decorative head motion")
  await page.emulateMedia({ forcedColors: "none" })

  await page.emulateMedia({ reducedMotion: "reduce" })
  await checkNoLoops("Reduced motion must remove ambient head cycles")
  for (const direction of ["ltr", "rtl"] as const) {
    await demo.evaluate((element, dir) => element.setAttribute("dir", dir), direction)
    const checkFill = async (value: 0 | 50 | 100) => {
      await checkValue(value)
      const fills = await tracks.evaluateAll(
        (nodes, dir) =>
          nodes.map((track) => {
            const { left, right, width } = track.getBoundingClientRect()
            return [...track.querySelectorAll("[data-sd-textured-progress-layer]")].map((layer) => {
              const rect = layer.getBoundingClientRect()
              return {
                ratio: Math.max(0, Math.min(right, rect.right) - Math.max(left, rect.left)) / width,
                anchored: dir === "ltr" ? rect.left <= left + 0.5 : rect.right >= right - 0.5,
              }
            })
          }),
        direction,
      )
      assert.ok(
        fills.every(
          (parts) =>
            parts.length > 0 &&
            parts.every(({ ratio, anchored }) =>
              value === 0 ? ratio < 0.005 : value === 100 ? ratio > 0.995 : anchored && Math.abs(ratio - 0.5) < 0.15,
            ),
        ),
        `${direction}: texture coverage does not reflect ${value}%: ${JSON.stringify(fills)}`,
      )
      assert.ok(
        await layers.evaluateAll((nodes) =>
          nodes.every((layer) =>
            layer
              .getAnimations()
              .every((animation) =>
                (animation.effect as KeyframeEffect)
                  .getKeyframes()
                  .every((frame) =>
                    ["transform", "translate", "scale", "rotate"].every((property) => !(property in frame)),
                  ),
              ),
          ),
        ),
        "Texture positions must settle immediately under reduced motion",
      )
    }
    await slider.press("Home")
    await checkFill(0)
    for (let i = 0; i < 5; i++) await slider.press("PageUp")
    await checkFill(50)
    await slider.press("End")
    await checkFill(100)
  }
  await demo.evaluate((el) => el.removeAttribute("dir"))
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForFunction(() => {
    const nodes = [...document.querySelectorAll('.stage-demo [data-slot="textured-progress-track"]')]
    return (
      nodes.length === 3 &&
      nodes.every((node) => {
        const box = node.getBoundingClientRect()
        return box.left >= 0 && box.right <= window.innerWidth && box.width > 0
      })
    )
  })
  console.log(
    `✓ textured-progress: three idle heads (${idleFrames.join("/")} frames), stable progress/controls, pause/offscreen, exact reduced endpoints, RTL and mobile`,
  )
}

async function checkAurora(page: Page) {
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
  await page.getByRole("button", { name: "List", exact: true }).click()
  const indicator = page.locator(".blocks-filter-indicator")
  await indicator.waitFor()
  const frames = await sample(page, ".blocks-filter-indicator", async () => {
    await page.getByRole("button", { name: /^Work & planning/ }).click()
    await page.getByRole("button", { name: /^Accounts & commerce/ }).click()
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

async function checkHeroLayout(page: Page) {
  await page.setViewportSize({ width: 960, height: 720 })
  await page.goto(`${base}/`)
  await page.keyboard.press("Tab")
  const hero = page.locator(".home-hero")
  await hero.locator('.hero-spawn[data-spawn-phase="live"]').waitFor()
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.evaluate(() => document.fonts.ready)
  for (const [width, height] of [
    [960, 720],
    [900, 720],
    [844, 390],
    [667, 375],
    [640, 360],
    [320, 568],
    [1280, 720],
  ] as const) {
    await page.setViewportSize({ width, height })
    await page.waitForFunction(() => {
      const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect()
      const copy = box(".home-hero-copy")
      const github = box(".github-link")
      const word = box(".hero-wordmark-region")
      const demo = box(".hero-spawn")
      const next = box(".hero-next")
      const dock = box(".site-dock")
      const apart = (a: DOMRect, b: DOMRect) =>
        a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top
      return (
        demo.width > 0 &&
        demo.height > 0 &&
        demo.left >= 0 &&
        demo.right <= innerWidth &&
        [copy, demo, next].every((box) => box.bottom <= dock.top && apart(box, word)) &&
        apart(github, box(".logo")) &&
        apart(github, box(".theme-toggle")) &&
        apart(copy, demo) &&
        apart(copy, next) &&
        apart(demo, next)
      )
    })
  }
  console.log("✓ homepage: autoplay after Tab and distinct copy, demo, controls and wordmark across resizes")
}

async function checkHomeFinale(page: Page) {
  await page.goto(`${base}/`)
  const heading = page.getByRole("heading", { name: "Start building with Sodium", exact: true })
  await heading.waitFor()
  const finale = page.locator(".finale-copy")
  const scrollToFraction = (fraction: number) =>
    finale.evaluate((el, fraction) => {
      const box = el.getBoundingClientRect()
      const dock = document.querySelector(".site-dock")!.getBoundingClientRect()
      window.scrollBy({ top: box.top - dock.top + box.height * fraction, behavior: "instant" })
    }, fraction)
  const frames = await sample(page, ".finale-copy h2 > span", () => scrollToFraction(1.2))
  assert.ok(frames > 5, "The finale should animate as the heading comes into view")
  const solid = () =>
    page.waitForFunction(
      () => getComputedStyle(document.querySelector(".finale-copy h2 > span:last-child")!, "::after").opacity === "0",
    )
  await solid()
  await scrollToFraction(0.5)
  await page.waitForFunction(() => {
    const word = document.querySelector(".finale-copy h2 > span:last-child")!
    const opacity = Number(getComputedStyle(word).opacity)
    return opacity > 0 && opacity < 0.8 && getComputedStyle(word, "::after").opacity === "1"
  })
  assert.equal(
    await heading
      .locator("span")
      .first()
      .evaluate((el) => getComputedStyle(el).opacity),
    "1",
  )
  await scrollToFraction(1.2)
  await solid()
  console.log(`✓ homepage: ${frames} distinct finale frames, reverse to dots and resume from a partial scroll`)
}

async function checkHome(page: Page) {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto(`${base}/`)
  const hero = page.locator(".home-hero")
  await hero.waitFor()
  await page.waitForFunction(() => document.fonts.status === "loaded")
  const bandBackgrounds = () =>
    page
      .locator(".home-hero, .home-band")
      .evaluateAll((bands) => bands.map((band) => getComputedStyle(band).backgroundColor))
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

  const slot = hero.locator(".hero-spawn")
  await slot.waitFor()
  assert.equal(await slot.getAttribute("data-component"), "dynamic-island")
  assert.equal(await hero.getAttribute("data-home-motion"), "paused")
  assert.equal(await slot.getAttribute("data-spawn-phase"), "live")
  const copy = hero.locator(".home-hero-copy")
  const before = await copy.boundingBox()
  const cycle = hero.getByRole("button", { name: "Cycle live status" })
  const target = await cycle.boundingBox()
  assert.ok(target && target.height >= 44 && target.width >= 44, "Hero controls must retain 44px mobile targets")
  await cycle.click()
  assert.equal(await slot.locator('[data-slot="dynamic-island"]').getAttribute("data-state"), "activity")
  const nextDemo = hero.getByRole("button", { name: "Next demo" })
  const nextBox = await nextDemo.boundingBox()
  assert.ok(nextBox && nextBox.height >= 44)
  for (const route of [
    "/blocks/dynamic-island",
    "/blocks/split-flap",
    "/blocks/flip-card",
    "/components/dot-matrix",
    "/blocks/text-morph",
    "/components/otp-input",
    "/components/animated-number",
    "/components/thinking-indicator",
    "/components/tool-call",
    "/components/run-status",
  ]) {
    assert.equal(await slot.count(), 1)
    assert.equal(await slot.getAttribute("data-component"), route.split("/").at(-1))
    assert.equal(await slot.getAttribute("data-spawn-phase"), "live")
    assert.equal(await hero.locator(".hero-caption").getAttribute("href"), route)
    assert.deepEqual(await copy.boundingBox(), before, "Changing demos must not move the copy")
    assert.deepEqual(await nextDemo.boundingBox(), nextBox, "Changing captions must not move Next demo")
    if (route === "/components/otp-input") {
      const input = slot.getByRole("textbox", { name: "Verification code" })
      await input.click()
      await page.keyboard.type("123456")
      assert.equal(await input.inputValue(), "123456")
      assert.equal(await slot.locator("output").innerText(), "✓ Verified")
    }
    if (route === "/components/run-status") {
      await page.setViewportSize({ width: 1280, height: 720 })
      await slot.locator(".hero-caption").waitFor()
      assert.equal(await slot.getAttribute("data-component"), "run-status")
      await page.setViewportSize({ width: 390, height: 844 })
      await hero.locator(".hero-controls .hero-caption").waitFor()
    }
    await nextDemo.press("Enter")
  }
  assert.equal(await slot.getAttribute("data-component"), "dynamic-island")
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth))
  console.log("✓ homepage: keyboard demo navigation, stable touch targets, canonical links and editable OTP")

  const workbench = page.locator(".home-showcase")
  await workbench.scrollIntoViewIfNeeded()
  await page.waitForFunction(() => {
    const row = document.querySelector('.workbench-group button[aria-current="true"]')?.getBoundingClientRect()
    const indicator = document.querySelector(".workbench-selector")?.getBoundingClientRect()
    return row && indicator && Math.abs(row.x - indicator.x) < 1 && Math.abs(row.y - indicator.y) < 1
  })
  await workbench.getByRole("searchbox", { name: "Search components" }).fill("Reorder List")
  const row = workbench.getByRole("button", { name: "Reorder List", exact: true })
  await row.press("Enter")
  await row.press("Space")
  await page.waitForFunction(() => document.querySelector(".workbench-stage-head h3")?.textContent === "Reorder List")
  assert.equal(new URL(page.url()).pathname, "/")
  assert.equal(await row.getAttribute("aria-pressed"), "true")
  assert.equal(
    await workbench.getByRole("link", { name: "Open docs" }).getAttribute("href"),
    "/components/reorder-list",
  )
  assert.equal(await workbench.locator(".workbench-preview").evaluate((el) => getComputedStyle(el).opacity), "1")

  const features = page.locator(".home-feature-grid")
  assert.equal(await features.locator(".home-feature-card").count(), 3)
  await page.locator(".home-feature-tabs").getByRole("button", { name: "Sodium MCP", exact: true }).click()
  assert.equal(await features.locator(".home-feature-card:visible").count(), 1)
  const mcpCard = features.locator(".home-feature-card").filter({ hasText: "Sodium MCP" })
  assert.equal(await mcpCard.getByRole("link", { name: "Sodium MCP" }).getAttribute("href"), "/docs/mcp")
  const run = mcpCard.locator(".feature-motion-run")
  await run.waitFor({ state: "visible" })
  await run.click()
  await page.waitForFunction(() => {
    const frames = document.querySelectorAll<HTMLButtonElement>(".feature-motion-frames button")
    return (
      frames.length >= 2 && !frames[0].disabled && frames[frames.length - 1].getAttribute("aria-pressed") === "true"
    )
  })
  const frames = mcpCard.getByRole("group", { name: "Captured frames" }).getByRole("button")
  const marker = mcpCard.locator(".feature-motion-marker")
  const end = await marker.evaluate((el) => getComputedStyle(el).transform)
  await frames.first().click()
  assert.equal(await frames.first().getAttribute("aria-pressed"), "true")
  assert.equal(await frames.last().getAttribute("aria-pressed"), "false")
  assert.notEqual(await marker.evaluate((el) => getComputedStyle(el).transform), end)
  console.log("✓ homepage: one mobile tool panel and playable MCP frame inspection")

  const faq = page.locator(".home-faq")
  assert.equal(await faq.locator('[aria-expanded="true"]').count(), 0)
  await faq.getByRole("button", { name: "What is Sodium?", exact: true }).click()
  await faq.getByRole("button", { name: "How do I install Sodium?", exact: true }).click()
  assert.equal(await faq.locator('[aria-expanded="true"]').count(), 1)
  assert.equal(await faq.locator('[aria-expanded="true"]').textContent(), "How do I install Sodium?")
  assert.equal(await page.locator(".finale-pile").count(), 0)
  const finale = page.locator(".home-finale")
  await finale.scrollIntoViewIfNeeded()
  assert.ok(
    await finale
      .locator("h2 > span")
      .evaluateAll((words) => words.every((el) => getComputedStyle(el).transform === "none")),
    "Reduced motion should keep the finale words in place",
  )
  assert.equal(await finale.getByRole("link", { name: "Get started" }).getAttribute("href"), "/docs")
  console.log("✓ homepage: selectable workbench, single-open FAQ and real finale CTA")
}

async function checkTheater(page: Page, width: number, height: number) {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.setViewportSize({ width, height })
  await page.goto(`${base}/`)
  await page.waitForFunction(() => document.fonts.status === "loaded")
  const headings = await page
    .locator(".home-title, .home-heading > h2, .footer-inner")
    .evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().left))
  assert.equal(headings.length, 6)
  assert.ok(Math.max(...headings) - Math.min(...headings) < 1, `Homepage left edges differ at ${width}px`)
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
    await page.evaluate(() => {
      const top = document.querySelector(".site-chrome .logo")!.getBoundingClientRect().bottom
      const bottom = document.querySelector(".site-dock")!.getBoundingClientRect().top
      return Array.from(document.querySelectorAll(".home-band")).every((el) => {
        const available = el.matches(".home-showcase, .home-exhibit-section") ? bottom - top : innerHeight
        return el.getBoundingClientRect().height <= available + 1
      })
    }),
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
  if (width > 800) {
    const faq = page.locator(".home-faq")
    const first = faq.getByRole("button", { name: "What is Sodium?", exact: true })
    const other = faq.getByRole("button", { name: "Are Sodium components accessible?", exact: true })
    await faq.scrollIntoViewIfNeeded()
    const offset = () => other.evaluate((el) => el.getBoundingClientRect().top + window.scrollY)
    const before = await offset()
    await first.click()
    assert.equal(await first.getAttribute("aria-expanded"), "false")
    assert.equal(await offset(), before, "Toggling an FAQ moved the other column")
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
  "mosaic-reveal": checkMosaicReveal,
  "feedback-roadmap": checkFeedbackRoadmapMotion,
  "flicker-grid": checkFlickerArtwork,
  "textured-progress": checkTexturedProgress,
  aurora: checkAurora,
  "text-morph": checkTextMorph,
  "trip-itinerary": checkTripItinerary,
}

try {
  const sharedJobs: ((page: Page) => Promise<void>)[] = [
    (page) => checkTheater(page, 1440, 900),
    (page) => checkTheater(page, 1280, 720),
    (page) => checkTheater(page, 390, 844),
    checkHeroLayout,
    checkHomeFinale,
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
        await page.route("https://api.github.com/repos/hluaguo/sodium", (route) =>
          route.fulfill({ json: { stargazers_count: 1234 } }),
        )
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
