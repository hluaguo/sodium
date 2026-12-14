import { itemHref, getItem } from "../../sodium/registry/registry.ts"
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
    await page.goto(base + itemHref(getItem(name)!))
    await stage.locator(`[data-slot="${name}"]`).waitFor()
    await page.evaluate(() => document.fonts.ready)
    await stage.scrollIntoViewIfNeeded()
  }

  await open("image-compare")
  await stage.getByRole("slider", { name: "Comparison position" }).focus()
  for (const target of ["nth-of-type(3)", "nth-of-type(1)"]) {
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
    "[data-sd-image-compare-controls] button:nth-of-type(3)",
    8,
  )
  assert.equal(distinct(reduced), 2, "Reduced-motion presets must jump directly")
  await page.emulateMedia({ reducedMotion: "no-preference" })

  await open("scroll-progress")
  const rail = stage.locator("[data-sd-scroll-progress-rail] [data-slot=progress-indicator]")
  const scroll = await sample(
    stage,
    "[data-sd-scroll-progress-rail] [data-slot=progress-indicator]",
    '[aria-label="Jump to Resolution"]',
    90,
  )
  assert.ok(distinct(scroll) > 5, "Progress must animate over a section jump")
  assert.equal(await rail.evaluate((el) => Number.parseFloat(getComputedStyle(el).scale)), 1)
  await stage.locator("[data-sd-scroll-progress-reader]").hover()
  await page.mouse.wheel(0, -100)
  await page.waitForFunction(
    () =>
      getComputedStyle(
        document.querySelector(".stage-demo [data-sd-scroll-progress-rail] [data-slot=progress-indicator]")!,
      ).transitionProperty === "none",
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
