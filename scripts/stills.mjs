import { mkdir, readdir, readFile, writeFile } from "node:fs/promises"
import { createCanvas, loadImage } from "@napi-rs/canvas"
import { chromium } from "@playwright/test"

const items = [
  "activity-heatmap",
  "agent-composer",
  "animated-number",
  "calendar",
  "color-picker",
  "command",
  "connection-beam",
  "diff-review",
  "dot-matrix",
  "dynamic-island",
  "easing-editor",
  "execution-inspector",
  "flip-card",
  "image-compare",
  "line-chart",
  "media-queue",
  "morph-card",
  "orbit",
  "order-tracker",
  "otp-input",
  "place-explorer",
  "product-configurator",
  "prompt-composer",
  "slider",
  "split-flap",
  "terminal",
  "portfolio",
  "product-landing",
  "saas-landing",
  "event-landing",
  "ai-chat",
  "year-in-review",
]
const root = new URL("../site/stills/", import.meta.url)
const posters = new URL("../frames/kit/library/posters/", import.meta.url)
const origin = process.argv[2] ?? "http://localhost:5173"

async function shrink(source, target, width, quality) {
  const image = await loadImage(source)
  const canvas = createCanvas(width, (width * 9) / 16)
  const pen = canvas.getContext("2d")
  pen.imageSmoothingQuality = "high"
  pen.drawImage(image, 0, 0, canvas.width, canvas.height)
  await writeFile(target, await canvas.encode("webp", quality))
}

await mkdir(new URL("frames/", root), { recursive: true })
await mkdir(new URL("ui/", root), { recursive: true })
for (const file of await readdir(posters)) {
  if (file.endsWith(".webp"))
    await shrink(await readFile(new URL(file, posters)), new URL("frames/" + file, root), 384, 62)
}
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
const page = await browser.newPage({
  viewport: { width: 1440, height: 1000 },
  colorScheme: "light",
  deviceScaleFactor: 1.5,
})
for (const name of items) {
  await page.goto(`${origin}/library?q=${name}`)
  const card = page
    .locator(`li[data-collection-key$=":${name}"]:not([data-collection-key^="frame"]) .shelf-media`)
    .first()
  await card.scrollIntoViewIfNeeded()
  await card.locator("[data-fit-ready]").waitFor()
  await page.waitForTimeout(1200)
  await shrink(await card.screenshot(), new URL("ui/" + name + ".webp", root), 640, 78)
}
await browser.close()
