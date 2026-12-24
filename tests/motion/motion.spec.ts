import { itemHref, getItem } from "../../sodium/registry/registry.ts"
import assert from "node:assert/strict"
import { expect, test, type Page } from "@playwright/test"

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
  await page.goto(itemHref(getItem(entry.name)!))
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
}

async function checkProductConfigurator(page: Page) {
  await page.goto("/blocks/product-configurator")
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
}

async function checkDogEarBookmark(page: Page) {
  await page.goto("/components/dog-ear-bookmark")
  const toggle = scope(page).getByRole("button", { name: "Bookmark Harmonics" })
  const front = toggle.locator("[data-sd-ear-front]")
  const back = toggle.locator("[data-sd-ear-back]")
  await toggle.focus()
  const bounds = await toggle.boundingBox()
  const frames = await sample(page, ".stage-demo [data-sd-ear-back]", () => page.keyboard.press("Space"))
  assert.ok(frames > 5, "The corner should turn through intermediate angles")
  assert.equal(await toggle.getAttribute("aria-pressed"), "true")
  const folded = await back.evaluate((el) => getComputedStyle(el).transform)
  assert.deepEqual(await toggle.boundingBox(), bounds)
  await page.keyboard.press("Enter")
  await front.evaluate(async (face) => {
    const turn = face.getAnimations().find((a) => a instanceof CSSTransition && a.transitionProperty === "transform")
    if (!turn) throw new Error("The corner did not start unfolding")
    await turn.ready
    turn.currentTime = Number(turn.effect!.getTiming().duration) / 2
  })
  await page.keyboard.press("Space")
  await toggle.evaluate((button) => Promise.allSettled(button.getAnimations({ subtree: true }).map((a) => a.finished)))
  assert.equal(await toggle.getAttribute("aria-pressed"), "true")
  assert.equal(await back.evaluate((el) => getComputedStyle(el).transform), folded)
  assert.ok(await toggle.evaluate((el) => document.activeElement === el))
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.keyboard.press("Enter")
  assert.equal(await toggle.getAttribute("aria-pressed"), "false")
  assert.equal(await front.evaluate((el) => getComputedStyle(el).transform), "none")
  assert.equal(await back.evaluate((el) => getComputedStyle(el).transform), "none")
  await back.evaluate((el) => Promise.allSettled(el.getAnimations().map((a) => a.finished)))
  assert.equal(await back.evaluate((el) => getComputedStyle(el).opacity), "0")
}

async function checkFolioTurn(page: Page) {
  await page.goto("/components/folio-turn")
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
}

async function checkComparisonTable(page: Page) {
  await page.goto("/blocks/comparison-table")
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
}

async function checkFocusGrid(page: Page) {
  await page.goto("/components/focus-grid")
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
}

async function checkMoirePrint(page: Page) {
  await page.goto("/components/moire-print")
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
}

async function checkLens(page: Page) {
  await page.goto("/components/lens")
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
}

async function checkBorderGlow(page: Page) {
  await page.goto("/components/border-glow")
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
}

async function checkShineText(page: Page) {
  await page.goto("/components/shine-text")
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
}

async function checkMosaicReveal(page: Page) {
  await page.goto("/components/mosaic-reveal")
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
}

async function checkFeedbackRoadmapMotion(page: Page) {
  await page.goto("/blocks/feedback-roadmap")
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
}

async function checkFlickerArtwork(page: Page) {
  await page.goto("/components/flicker-grid")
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
}

async function checkTexturedProgress(page: Page) {
  await page.goto("/components/textured-progress")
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
}

async function checkAurora(page: Page) {
  await page.goto("/components/aurora")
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
}

async function checkTextMorph(page: Page) {
  await page.goto("/components/text-morph")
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
  await page.goto("/blocks/trip-itinerary")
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
}

async function checkShelf(page: Page) {
  await page.goto("/blocks?view=index")
  const sizes = page.getByRole("group", { name: "Size", exact: true })
  const marker = '[aria-label="Size"] .segmented-indicator'
  const indicator = page.locator(marker)
  await indicator.waitFor()
  const frames = await sample(page, marker, async () => {
    await sizes.getByRole("button", { name: "Whole" }).click()
    await sizes.getByRole("button", { name: "Any size" }).click()
  })
  assert.ok(frames > 5, "The size indicator did not glide between choices")
  const properties = await indicator.evaluate((el) => getComputedStyle(el).transitionProperty)
  assert.equal(properties, "transform, opacity")
  const final = await sizes.evaluate((group) => {
    const active = group.querySelector("[aria-pressed='true']")!.getBoundingClientRect()
    const marker = group.querySelector(".segmented-indicator")!.getBoundingClientRect()
    return [active.x - marker.x, active.y - marker.y, active.width - marker.width, active.height - marker.height]
  })
  assert.ok(
    final.every((delta) => Math.abs(delta) < 1.5),
    "Interrupted indicator must settle on the final choice",
  )
}

async function checkHeroLayout(page: Page) {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/")
  await page.locator(".hero-handle").waitFor()
  await page.evaluate(() => document.fonts.ready)
  for (const [width, height] of [
    [960, 720],
    [900, 720],
    [844, 390],
    [667, 375],
    [640, 360],
    [390, 844],
    [360, 740],
    [320, 568],
    [1280, 720],
    [1920, 1080],
  ] as const) {
    await page.setViewportSize({ width, height })
    await expect
      .poll(
        () =>
          page.evaluate(() => {
            const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect()
            const apart = (a: DOMRect, b: DOMRect) =>
              a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top
            const hero = box(".home-hero")
            const [tools, handle] = [box(".site-tools"), box(".hero-handle")]
            const parts = [
              box(".hero-intro"),
              ...[...document.querySelectorAll(".home-hero-copy :is(a, button)")].map((el) =>
                el.getBoundingClientRect(),
              ),
            ]
            return [
              document.documentElement.scrollWidth > innerWidth && "the page scrolls sideways",
              tools.right > innerWidth - 4 && "the header is cut off",
              !(apart(tools, box(".logo")) && apart(tools, box(".site-nav"))) && "the header overlaps",
              handle.top + 10 < box(".site-chrome").bottom && "the handle is under the header",
              !parts.every((part) => apart(part, handle)) && "the handle covers the copy",
              !parts.every((part, i) => parts.every((other, j) => i === j || apart(part, other))) &&
                "the copy overlaps",
              !parts.every((part) => part.left >= 0 && part.right <= innerWidth && part.bottom <= hero.bottom) &&
                "the copy leaves the hero",
            ].filter(Boolean)
          }),
        { message: `Hero at ${width}x${height}` },
      )
      .toEqual([])
  }
}

async function checkHeroCurve(page: Page) {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto("/")
  const hero = page.locator(".home-hero")
  const handle = hero.getByRole("button", { name: "Change the curve" })
  await expect(page.getByRole("heading", { level: 1, name: "Feel the motion of agents" })).toHaveCount(1)
  const easing = () => handle.innerText()
  const start = await easing()
  await expect.poll(easing, { message: "The curve should move on its own" }).not.toBe(start)
  const grip = async () => {
    const box = (await handle.boundingBox())!
    return [box.x + box.width / 2, box.y + box.height / 2] as const
  }
  await page.mouse.move(...(await grip()))
  await page.mouse.down()
  await page.mouse.move(900, 200, { steps: 6 })
  await page.mouse.up()
  await expect
    .poll(async () => Math.hypot((await grip())[0] - 900, (await grip())[1] - 200), {
      message: "The handle should stay where it is dropped",
    })
    .toBeLessThan(3)
  const dragged = await easing()
  await handle.press("Enter")
  await expect.poll(easing, { message: "A press should pull the next curve" }).not.toBe(dragged)
  const film = hero.getByRole("link", { name: "Through the Letter" })
  await expect(film).toHaveAttribute("inert", "")
  await page.evaluate(() => {
    const track = document.querySelector<HTMLElement>(".hero-track")!
    scrollTo({ top: track.offsetHeight - innerHeight, behavior: "instant" })
  })
  await expect(film).not.toHaveAttribute("inert", "")
  await expect(film).toHaveAttribute("href", "/frames/through-letter")
  await expect(handle).toHaveAttribute("inert", "")
}

async function checkJourney(page: Page) {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto("/")
  const dot = page.locator(".journey-dot")
  await expect(dot).toHaveCount(1)
  const gap = (target: string) =>
    page.evaluate((target) => {
      const middle = (selector: string) => {
        const box = document.querySelector(selector)!.getBoundingClientRect()
        return [box.x + box.width / 2, box.y + box.height / 2] as const
      }
      const [here, there] = [middle(".journey-dot"), middle(target)]
      return Math.hypot(here[0] - there[0], here[1] - there[1])
    }, target)
  const timeout = 20_000
  const visit = async (area: string, target: string, reach: number) => {
    await page.evaluate((area) => {
      const box = document.querySelector(area)!.getBoundingClientRect()
      scrollTo({ top: scrollY + box.top - 60, behavior: "instant" })
    }, area)
    await expect.poll(() => gap(target), { timeout, message: `The dot should arrive at ${target}` }).toBeLessThan(reach)
  }
  await visit(".hero-track", ".hero-handle", 4)
  await visit(".home-run", ".run-ball", 4)
  await visit(".home-showcase", '.workbench-group button[aria-current="true"]', 160)
  await visit(".home-exhibit-section", ".theater-progress", 160)
  await visit(".home-faq", '.home-faq [data-slot="accordion-trigger"][aria-expanded="true"]', 320)
  await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }))
  await expect.poll(() => gap(".wordmark-dot"), { timeout }).toBeLessThan(40)
  await visit(".hero-track", ".hero-handle", 4)
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [844, 390],
    [1024, 768],
    [1280, 720],
  ] as const) {
    await page.setViewportSize({ width, height })
    await visit(".hero-track", ".hero-handle", 4)
    await visit(".home-run", ".run-ball", 4)
    await page.evaluate(() => {
      const box = document.querySelector(".home-run")!.getBoundingClientRect()
      scrollTo({ top: scrollY + box.bottom - innerHeight, behavior: "instant" })
    })
    await expect
      .poll(
        async () => {
          const ball = (await page.locator(".run-ball").boundingBox())!
          return ball.x < width * 0.2 && ball.y > height * 0.6 && ball.y + ball.height <= height
        },
        { timeout, message: "The ball should finish its roll on the screen" },
      )
      .toBe(true)
    if (width < 760) await visit(".home-exhibit-section", '.exhibit-tabs [aria-pressed="true"]', 80)
    for (const [leaving, entering] of [
      [".home-direct", ".home-features"],
      [".home-features", ".home-faq"],
    ] as const) {
      const nearest = await page.evaluate(
        async ([leaving, entering]) => {
          const edge = (selector: string, side: "top" | "bottom") =>
            scrollY + document.querySelector(selector)!.getBoundingClientRect()[side]
          const from = edge(leaving, "bottom") - innerHeight * 0.78
          const to = edge(entering, "top") - innerHeight * 0.22
          const frame = () => new Promise(requestAnimationFrame)
          const text = document.createRange()
          text.selectNodeContents(document.querySelector(`${entering} h2`)!)
          let nearest = Infinity
          let seen = 0
          for (let i = 0; i <= 45; i++) {
            scrollTo({ top: from + ((to - from) * i) / 45, behavior: "instant" })
            await frame()
            await frame()
            const dot = document.querySelector(".journey-dot")!.getBoundingClientRect()
            if (dot.bottom > 0 && dot.top < innerHeight) seen++
            for (const line of text.getClientRects())
              nearest = Math.min(
                nearest,
                Math.max(line.left - dot.right, dot.left - line.right, line.top - dot.bottom, dot.top - line.bottom),
              )
          }
          return seen > 22 ? nearest : -Infinity
        },
        [leaving, entering] as const,
      )
      assert(
        nearest >= -1,
        `The dot should stay on the screen and pass beside the ${entering} text at ${width}px (${nearest})`,
      )
    }
    if (width > 760) continue
    await visit(".home-finale", ".home-finale", 400)
    await page.mouse.move(width - 40, height / 2)
    await expect
      .poll(
        () =>
          page.evaluate(
            () =>
              document.querySelector(".journey-dot")!.getBoundingClientRect().right -
              document.documentElement.clientWidth,
          ),
        { timeout, message: "The lamp should follow the pointer past the edge of the screen" },
      )
      .toBeGreaterThan(8)
    const spare = await page.evaluate(() => document.documentElement.clientWidth - document.documentElement.scrollWidth)
    assert(spare >= 0, "The dot should not widen the page when it becomes the lamp")
    await page.mouse.move(0, 0)
  }
  await page.emulateMedia({ reducedMotion: "reduce" })
  await expect(dot).toBeHidden()
  await expect(page.locator(".run-ball")).toHaveCSS("visibility", "visible")
}

async function checkDarkSection(page: Page) {
  await page.emulateMedia({ colorScheme: "light" })
  await page.goto("/")
  const [ground, title] = await page.locator(".home-direct").evaluate((section) => {
    const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!
    const light = (color: string) => {
      pen.fillStyle = color
      pen.fillRect(0, 0, 1, 1)
      return pen.getImageData(0, 0, 1, 1).data[0]!
    }
    return [
      light(getComputedStyle(section).backgroundColor),
      light(getComputedStyle(section.querySelector("h2")!).color),
    ] as const
  })
  assert(
    ground < 40 && title > 200,
    `The film section should stay dark in the light theme (ground ${ground}, title ${title}). The build resolves light-dark() at the root, so a dark section needs its own token values`,
  )
}

async function checkWordmark(page: Page) {
  await page.goto("/docs")
  const mark = page.locator(".working-wordmark")
  await mark.scrollIntoViewIfNeeded()
  const drawn = () => mark.evaluate((el) => el.innerHTML)
  const start = await drawn()
  await expect.poll(drawn, { message: "The letters should play when they come into view" }).not.toBe(start)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await expect(mark.locator(".wordmark-dot")).toHaveAttribute("cx", "398.0")
  const rest = await drawn()
  await mark.click()
  assert.equal(await drawn(), rest, "Reduced motion keeps the letters still")
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await mark.click()
  await expect.poll(drawn, { message: "A click should play the letters" }).not.toBe(rest)
}

async function checkHomeFinale(page: Page) {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto("/")
  const finale = page.locator(".home-finale")
  await finale.scrollIntoViewIfNeeded()
  await finale.getByRole("heading", { name: "Start building with Sodium" }).waitFor()
  const light = finale.locator(".lamp-lit")
  const mask = () => light.evaluate((el) => (el as HTMLElement).style.maskImage)
  const start = await mask()
  await expect.poll(mask, { message: "The lamp should move on its own" }).not.toBe(start)
  const spot = async () =>
    (await mask())
      .match(/at (-?[\d.]+)px (-?[\d.]+)px/)!
      .slice(1)
      .map(Number)
  for (const [x, y] of [
    [1000, 200],
    [300, 360],
  ] as const) {
    const box = (await finale.boundingBox())!
    await page.mouse.move(box.x + x, box.y + y)
    await expect
      .poll(async () => Math.hypot((await spot())[0]! - x, (await spot())[1]! - y), {
        message: "The lamp should settle under the pointer",
      })
      .toBeLessThan(2)
  }
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.mouse.move(0, 0)
  const middle = (await finale.boundingBox())!.width / 2
  await expect.poll(async () => (await spot())[0], { message: "Reduced motion centers the lamp" }).toBe(middle)
}

async function expectFilmFacesHeld(page: Page, families: string[]) {
  await page.evaluate(() => {
    const style = document.createElement("style")
    style.textContent = '@font-face { font-family: "Late"; src: local("Late") }'
    document.head.prepend(style)
  })
  const loaded = await page.evaluate(() =>
    Array.from(document.fonts)
      .filter((face) => face.status === "loaded")
      .map((face) => face.family.replaceAll('"', "")),
  )
  assert.deepEqual(
    families.filter((family) => !loaded.includes(family)),
    [],
    "A late stylesheet with an @font-face rule unloaded a film's typeface mid-play. Chrome resets faces declared in CSS, so register film faces with new FontFace() in site/lib/film-fonts.ts",
  )
}

async function checkFilmSeam(page: Page) {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto("/components/line-chart")
  const choices = page.getByRole("group", { name: "Show Line Chart as" })
  const demo = page.locator(".stage-demo")
  const film = choices.getByRole("button", { name: "Film" })
  const interfaceButton = choices.getByRole("button", { name: "UI" })
  await film.waitFor()
  assert.equal(await page.locator(".film-reel").count(), 0, "The film should load only when asked for")
  const frames = await sample(page, ".film-seam-window", () => film.click())
  assert.ok(frames > 5, "The film should wipe across the stage")
  await expect(film).toHaveAttribute("aria-pressed", "true")
  await expect(demo).toHaveAttribute("inert", "")
  const canvas = page.locator(".film-reel canvas")
  await expect(canvas).not.toHaveClass(/is-loading/)
  const typefaces = await page.evaluate(() =>
    Array.from(document.fonts)
      .filter((face) => face.status === "loaded")
      .map((face) => face.family.replaceAll('"', "")),
  )
  assert.ok(typefaces.includes("Newsreader Variable"), "A film should open in its own typefaces on a direct visit")
  await expectFilmFacesHeld(page, ["Newsreader Variable", "EB Garamond Variable", "Jost Variable", "Tinos"])
  const settled = () =>
    page.locator(".film-seam-window").evaluate((el) => Promise.all(el.getAnimations().map((item) => item.finished)))
  await settled()
  const [stage, reel] = [(await page.locator(".stage").boundingBox())!, (await canvas.boundingBox())!]
  assert.ok(reel.x >= stage.x - 1 && reel.x + reel.width <= stage.x + stage.width + 1, "The film should stay in frame")
  await interfaceButton.click()
  await settled()
  await expect(demo).not.toHaveAttribute("inert", "")
  await page.goto("/components/button")
  await page.locator(".demo-toolbar").waitFor()
  assert.equal(await page.locator(".film-switch").count(), 0)
}

async function checkHomeTypefaces(page: Page) {
  await page.addInitScript(() => {
    const drawn = new Set<string>()
    Object.assign(window, { drawnFonts: drawn })
    const proto = CanvasRenderingContext2D.prototype
    for (const name of ["fillText", "strokeText"] as const) {
      const draw = proto[name]
      proto[name] = function (...args) {
        const family = /"([^"]+)"/.exec(this.font)?.[1]
        if (args[0].trim() && family && !document.fonts.check(this.font)) drawn.add(family + " (not loaded)")
        else if (args[0].trim() && family) {
          const face = Array.from(document.fonts).some((item) => item.family.replaceAll('"', "") === family)
          drawn.add(face ? family : family + " (not declared)")
        }
        return draw.apply(this, args)
      }
    }
  })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/")
  await page.locator(".home-hero").waitFor()
  const drawn = () => page.evaluate(() => [...(window as unknown as { drawnFonts: Set<string> }).drawnFonts])
  const height = await page.evaluate(() => document.documentElement.scrollHeight)
  for (let y = 0; y < height; y += 300) {
    await page.evaluate((top) => scrollTo({ top, behavior: "instant" }), y)
    await page.waitForTimeout(120)
  }
  for (const film of await page.locator(".run-film").all()) {
    await film.scrollIntoViewIfNeeded()
    await film.hover({ force: true })
  }
  await page.locator(".seam-pairs").getByRole("button", { name: "Map", exact: true }).click()
  await expect.poll(drawn, { timeout: 15_000 }).toContain("IM Fell Double Pica")
  await page.locator(".home-request").evaluate((el) => {
    const { top, height } = el.getBoundingClientRect()
    scrollTo({ top: scrollY + top + (height - innerHeight) / 2, behavior: "instant" })
  })
  const loaded = () =>
    page.evaluate(() =>
      Array.from(document.fonts)
        .filter((face) => face.status === "loaded")
        .map((face) => face.family.replaceAll('"', "")),
    )
  await expect
    .poll(loaded, { timeout: 15_000 })
    .toEqual(expect.arrayContaining(["Inter Tight Variable", "League Gothic", "EB Garamond Variable", "Tinos"]))
  assert.ok(!(await loaded()).includes("Special Elite"), "The home page should load only the faces its films use")
  assert.deepEqual(
    (await drawn()).filter((family) => family.endsWith(")")),
    [],
    "A home page film drew text before its typeface arrived. Add the face to its filmFonts call and to site/lib/film-fonts.ts",
  )
  await expectFilmFacesHeld(page, [
    "Inter Tight Variable",
    "League Gothic",
    "Jost Variable",
    "EB Garamond Variable",
    "Tinos",
  ])
}

async function checkFilmBelt(page: Page) {
  await page.addInitScript(() => {
    const drawn = new Map<unknown, number>()
    Object.assign(window, { creditDraws: drawn })
    const proto = CanvasRenderingContext2D.prototype
    const name = "fillText"
    const draw = proto[name]
    proto[name] = function (...args) {
      if (this.canvas.closest('[href="/frames/cut-paper"]') && args[0].startsWith("Directed by")) {
        const now = document.timeline.currentTime
        drawn.set(now, (drawn.get(now) ?? 0) + 1)
      }
      return draw.apply(this, args)
    }
  })
  let release = () => {}
  const held = new Promise<void>((done) => {
    release = done
  })
  await page.route(/cut-paper.*\.js/, async (route) => {
    await held
    await route.continue()
  })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/")
  const belt = page.locator(".home-run")
  const film = belt.locator('[href="/frames/cut-paper"]')
  const roll = (to: number) =>
    belt.evaluate((el, at) => {
      const { top, height } = el.getBoundingClientRect()
      scrollTo({ top: scrollY + top + (height - innerHeight) * at, behavior: "instant" })
    }, to)
  for (const to of [1, 0.4, 1]) {
    await roll(to)
    await (to === 1 ? expect(film).toHaveAttribute("data-lit") : expect(film).not.toHaveAttribute("data-lit"))
  }
  release()
  const draws = () =>
    page.evaluate(() => [...(window as unknown as { creditDraws: Map<unknown, number> }).creditDraws.values()])
  await expect.poll(async () => (await draws()).length, { timeout: 20_000 }).toBeGreaterThan(5)
  assert.equal(Math.max(...(await draws())), 1, "A film asked for twice while loading should still have one player")
}

async function checkHome(page: Page) {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/")
  const hero = page.locator(".home-hero")
  await hero.waitFor()
  await page.waitForFunction(() => document.fonts.status === "loaded")
  const bandBackgrounds = () =>
    page
      .locator(".home-hero, .home-band:not(.home-finale, .home-direct)")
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
      "Every home band except the dark film section and finale must respond to the theme",
    )
    await page.reload()
    await hero.waitFor()
    assert.deepEqual(await bandBackgrounds(), toggled, "The explicit theme must survive reload")
  }
  await page.waitForFunction(() => document.fonts.status === "loaded")

  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth))

  const workbench = page.locator(".home-showcase")
  await workbench.scrollIntoViewIfNeeded()
  await page.waitForFunction(() => {
    const row = document.querySelector('.workbench-group button[aria-current="true"]')?.getBoundingClientRect()
    const indicator = document.querySelector(".workbench-selector")?.getBoundingClientRect()
    return row && indicator && Math.abs(row.x - indicator.x) < 1 && Math.abs(row.y - indicator.y) < 1
  })
  await workbench.getByRole("searchbox", { name: "Search components" }).fill("Glyph Editor")
  const row = workbench.getByRole("button", { name: "Glyph Editor", exact: true })
  await row.press("Enter")
  await row.press("Space")
  await page.waitForFunction(() => document.querySelector(".workbench-stage-head h3")?.textContent === "Glyph Editor")
  assert.equal(new URL(page.url()).pathname, "/")
  assert.equal(await row.getAttribute("aria-pressed"), "true")
  assert.equal(
    await workbench.getByRole("link", { name: "Open docs" }).getAttribute("href"),
    "/components/glyph-editor",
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

  const faq = page.locator(".home-faq")
  assert.equal(await faq.locator('[aria-expanded="true"]').count(), 0)
  await faq.getByRole("button", { name: "What is Sodium?", exact: true }).click()
  await faq.getByRole("button", { name: "How do I install Sodium?", exact: true }).click()
  assert.equal(await faq.locator('[aria-expanded="true"]').count(), 1)
  assert.equal(await faq.locator('[aria-expanded="true"]').textContent(), "How do I install Sodium?")
  const finale = page.locator(".home-finale")
  await finale.scrollIntoViewIfNeeded()
  assert.equal(await finale.getByRole("link", { name: "Get started" }).getAttribute("href"), "/docs")
}

async function checkTheater(page: Page, width: number, height: number) {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.setViewportSize({ width, height })
  await page.goto("/")
  await page.locator(".home-hero-copy").waitFor()
  await page.waitForFunction(() => document.fonts.status === "loaded")
  const headings = await page
    .locator(".home-hero-copy, .home-heading > h2, .footer-inner")
    .evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().left))
  assert.equal(headings.length, 9)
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
      const top = document.querySelector(".site-chrome")!.getBoundingClientRect().bottom
      const bottom = innerHeight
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
}

async function checkConnectionBeam(page: Page) {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.goto("/components/connection-beam")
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
}

const specializedCases = {
  "dog-ear-bookmark": checkDogEarBookmark,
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

test.use({ viewport: { width: 1280, height: 900 }, reducedMotion: "no-preference" })

let errors: string[] = []

test.beforeEach(async ({ page }) => {
  errors = []
  await page.route("https://api.github.com/repos/hluaguo/sodium", (route) =>
    route.fulfill({ json: { stargazers_count: 1234 } }),
  )
  page.on("pageerror", (error) => errors.push(error.message))
})

test.afterEach(() => assert.deepEqual(errors, []))

test.describe("shared", () => {
  test("theater desktop", ({ page }) => checkTheater(page, 1440, 900))
  test("theater laptop", ({ page }) => checkTheater(page, 1280, 720))
  test("theater mobile", ({ page }) => checkTheater(page, 390, 844))
  test("hero layout", ({ page }) => checkHeroLayout(page))
  test("hero curve", ({ page }) => checkHeroCurve(page))
  test("travelling dot", ({ page }) => {
    test.slow()
    return checkJourney(page)
  })
  test("dark film section", ({ page }) => checkDarkSection(page))
  test("working wordmark", ({ page }) => checkWordmark(page))
  test("home finale", ({ page }) => checkHomeFinale(page))
  test("home", ({ page }) => checkHome(page))
  test("home typefaces", ({ page }) => checkHomeTypefaces(page))
  test("film belt", ({ page }) => checkFilmBelt(page))
  test("film seam", ({ page }) => checkFilmSeam(page))
  test("shelf", ({ page }) => checkShelf(page))
})

for (const entry of cases)
  test.describe(entry.name, () => {
    test("sampled frames", ({ page }) => checkSampledMotion(page, entry))
  })

for (const [name, check] of Object.entries(specializedCases))
  test.describe(name, () => {
    test("behavior", ({ page }) => check(page))
  })
