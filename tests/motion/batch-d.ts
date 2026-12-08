/** Bidirectional block motion acceptance. Run after pnpm build. */
import assert from "node:assert/strict"
import type { AddressInfo } from "node:net"
import { chromium, type Locator } from "playwright-core"
import { preview } from "vite"

const server = await preview({ preview: { host: "127.0.0.1", port: 0 }, logLevel: "error" })
const base = `http://127.0.0.1:${(server.httpServer.address() as AddressInfo).port}`
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/usr/bin/chromium",
  headless: true,
})

/** Sample the actual composited state before, during and after each action. */
async function sample(stage: Locator, selector: string, trigger: string, count = 45) {
  return stage.evaluate(
    async (root, { selector, trigger, count }) => {
      const nodes = Array.from(root.querySelectorAll<HTMLElement>(selector))
      const capture = () =>
        nodes.map((node) => {
          const bounds = node.getBoundingClientRect()
          const style = getComputedStyle(node)
          return {
            x: bounds.x,
            y: bounds.y,
            w: bounds.width,
            h: bounds.height,
            opacity: Number(style.opacity),
            transform: style.transform,
            rotate: style.rotate,
            scale: style.scale,
          }
        })
      const frames = [capture()]
      root.querySelector<HTMLButtonElement>(trigger)!.click()
      for (let i = 0; i < count; i++) {
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
        frames.push(capture())
      }
      return frames
    },
    { selector, trigger, count },
  )
}

function distinct(frames: unknown[]) {
  return new Set(frames.map((frame) => JSON.stringify(frame))).size
}

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
  const stage = page.locator(".stage-demo")
  const open = async (name: string) => {
    await page.goto(`${base}/blocks/${name}`)
    await stage.locator(`[data-slot="${name}"]`).waitFor()
    await page.evaluate(() => document.fonts.ready)
    await stage.scrollIntoViewIfNeeded()
  }

  await open("bento-showcase")
  for (const target of ["last-child", "first-child"]) {
    const frames = await sample(stage, "[data-sd-bento-frame]", `[data-sd-bento-density] button:${target}`)
    assert.ok(distinct(frames) > 5, "Density must animate both ways")
    assert.ok(Math.abs(frames[0][0].h - frames[1][0].h) < 2, "Density must start from the current tile bounds")
    assert.ok(frames.at(-1)!.every((frame) => frame.transform === "none"))
  }
  for (let i = 0; i < 2; i++) {
    const frames = await sample(
      stage,
      "[data-sd-bento-square], [data-sd-bento-circle]",
      '[data-sd-bento-frame="Geometry"] button',
    )
    assert.ok(distinct(frames) > 5, "Geometry must cross-morph both ways")
    assert.ok(
      frames.every((frame) => frame[0].opacity + frame[1].opacity > 0.9),
      "Geometry must not vanish between shapes",
    )
  }

  await open("image-compare")
  for (const target of ["last-child", "first-child"]) {
    const frames = await sample(
      stage,
      "[data-sd-image-compare-clip], [data-after], [data-slot=slider-thumb]",
      `[data-sd-image-compare-controls] button:${target}`,
    )
    assert.ok(distinct(frames) > 5, "Divider must glide both ways")
    for (const [clip, artwork, thumb] of frames) {
      assert.ok(Math.abs(thumb.x + thumb.w / 2 - clip.x) < 1, "Divider and clip must remain synchronized")
      assert.ok(Math.abs(artwork.x - frames[0][1].x) < 1, "Artwork must stay anchored")
    }
  }
  const compare = stage.locator("[data-sd-image-compare-stage]")
  const rect = (await compare.boundingBox())!
  await page.mouse.move(rect.x + rect.width * 0.25, rect.y + rect.height / 2)
  await page.mouse.down()
  await page.mouse.move(rect.x + rect.width * 0.6, rect.y + rect.height / 2)
  assert.equal(await stage.locator("[data-sd-image-compare-value]").textContent(), "60%")
  assert.equal(
    await stage.locator("[data-slot=slider-thumb]").evaluate((el) => getComputedStyle(el).transitionProperty),
    "none",
  )
  await page.mouse.up()
  await page.emulateMedia({ reducedMotion: "reduce" })
  const reduced = await sample(
    stage,
    "[data-sd-image-compare-clip], [data-slot=slider-thumb]",
    "[data-sd-image-compare-controls] button:last-child",
    8,
  )
  assert.equal(distinct(reduced), 2, "Reduced-motion presets must jump directly")
  await page.emulateMedia({ reducedMotion: "no-preference" })

  await open("scroll-progress")
  const rail = stage.locator("[data-sd-scroll-progress-rail] > span")
  const scroll = await sample(stage, "[data-sd-scroll-progress-rail] > span", '[aria-label="Jump to Resolution"]', 90)
  assert.ok(distinct(scroll) > 5, "Progress must animate over a section jump")
  assert.equal(await rail.evaluate((el) => getComputedStyle(el).transform), "matrix(1, 0, 0, 1, 0, 0)")
  await stage.locator("[data-sd-scroll-progress-reader]").hover()
  await page.mouse.wheel(0, -100)
  await page.waitForFunction(
    () =>
      getComputedStyle(document.querySelector(".stage-demo [data-sd-scroll-progress-rail] > span")!)
        .transitionProperty === "none",
  )

  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 })
    await open("interactive-accordion-gallery")
    for (const panel of ["1", "0"]) {
      const frames = await sample(
        stage,
        "[data-sd-accordion-gallery-frame], [data-sd-gallery-content]",
        `[data-sd-gallery-panel="${panel}"] button`,
      )
      assert.ok(distinct(frames) > 5, "Gallery frames must animate both ways")
      assert.ok(
        frames.every((frame) => frame[1].opacity + frame[3].opacity > 0.9),
        "Outgoing and incoming plates must overlap during switching",
      )
      assert.ok(
        frames.at(-1)!.every((frame) => frame.transform === "none"),
        "Gallery must settle to its final geometry",
      )
      for (const frame of frames) {
        for (let i = 0; i < frame.length; i += 2) {
          const [panel, content] = frame.slice(i, i + 2)
          if (content.opacity < 0.01) continue
          assert.ok(
            content.x >= panel.x - 2 && content.x + content.w <= panel.x + panel.w + 2,
            "Artwork must stay within its changing panel",
          )
        }
      }
    }
  }
  console.log("PASS batch D bidirectional motion")
} finally {
  await browser.close()
  await new Promise<void>((resolve) => server.httpServer.close(() => resolve()))
}
