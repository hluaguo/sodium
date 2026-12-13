import { createCanvas, loadImage, type Image, type SKRSContext2D } from "@napi-rs/canvas"
import type { Frame } from "../capture/store.ts"
import { nearestIndex } from "../util/json.ts"

const BACKGROUND = "#181818"
const LABEL_FONT = "11px sans-serif"

export type Crop = [number, number, number, number]

export type PointerPoint = { ms: number; x: number; y: number; insideViewport?: boolean }

function context(width: number, height: number) {
  const canvas = createCanvas(width, height)
  const ctx = canvas.getContext("2d")
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = "high"
  return { canvas, ctx }
}

function label(ctx: SKRSContext2D, text: string, x: number, y: number) {
  ctx.fillStyle = "white"
  ctx.font = LABEL_FONT
  ctx.textBaseline = "top"
  ctx.fillText(text, x, y)
}

export async function imageSize(data: Buffer) {
  const image = await loadImage(data)
  return { width: image.width, height: image.height }
}

export async function cropFrames(frames: Frame[], crop: Crop | null): Promise<Frame[]> {
  if (!crop) return frames
  const [left, top, right, bottom] = crop
  const width = right - left
  const height = bottom - top
  return Promise.all(
    frames.map(async ({ ms, data }) => {
      const image = await loadImage(data)
      const { canvas, ctx } = context(width, height)
      ctx.drawImage(image, left, top, width, height, 0, 0, width, height)
      return { ms, data: await canvas.encode("jpeg", 90) }
    }),
  )
}

export async function filmstrip(frames: Frame[], pointerTrace: readonly PointerPoint[] = [], crop: Crop | null = null) {
  const columns = Math.min(frames.length, 3)
  const images = await Promise.all(frames.map((frame) => loadImage(frame.data)))
  const first = images[0]
  const width = Math.min(first.width, frames.length <= 5 ? 720 : 384)
  const height = Math.round((width * first.height) / first.width)
  const rows = Math.ceil(frames.length / columns)
  const { canvas, ctx } = context(columns * width, rows * (height + 22))
  ctx.fillStyle = BACKGROUND
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  let cursor: PointerPoint | null = null
  let pointerIndex = 0
  frames.forEach(({ ms }, index) => {
    const x = (index % columns) * width
    const y = Math.floor(index / columns) * (height + 22)
    const tile = images[index]
    const scale = width / tile.width
    ctx.drawImage(tile, x, y, width, height)
    while (pointerIndex < pointerTrace.length && pointerTrace[pointerIndex].ms <= ms)
      cursor = pointerTrace[pointerIndex++]
    if (cursor?.insideViewport) {
      const px = (cursor.x - (crop ? crop[0] : 0)) * scale
      const py = (cursor.y - (crop ? crop[1] : 0)) * scale
      if (px >= 5 && px < width - 5 && py >= 5 && py < height - 5) {
        ctx.beginPath()
        ctx.arc(x + px, y + py, 4, 0, Math.PI * 2)
        ctx.fillStyle = BACKGROUND
        ctx.fill()
        ctx.strokeStyle = "white"
        ctx.lineWidth = 1
        ctx.stroke()
      }
    }
    label(ctx, `${index}   +${ms} ms`, x + 4, y + height + 3)
  })
  return canvas.encode("jpeg", 85)
}

const CHANNEL_THRESHOLD = 12
const MINIMUM_PIXELS = 4

export type VisualChange = { frameIndex: number; ms: number; changedPixels: number }

export async function visualMotion(recording: Frame[]) {
  let previous: { width: number; height: number; pixels: Uint8ClampedArray } | null = null
  const changes: VisualChange[] = []
  for (const [index, { ms, data }] of recording.entries()) {
    const image = await loadImage(data)
    const { ctx } = context(image.width, image.height)
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(image, 0, 0)
    const pixels = ctx.getImageData(0, 0, image.width, image.height).data
    if (previous && previous.width === image.width && previous.height === image.height) {
      let changed = 0
      for (let i = 0; i < pixels.length; i += 4) {
        const difference = Math.max(
          Math.abs(pixels[i] - previous.pixels[i]),
          Math.abs(pixels[i + 1] - previous.pixels[i + 1]),
          Math.abs(pixels[i + 2] - previous.pixels[i + 2]),
        )
        if (difference > CHANNEL_THRESHOLD) changed++
      }
      if (changed >= MINIMUM_PIXELS) changes.push({ frameIndex: index, ms, changedPixels: changed })
    }
    previous = { width: image.width, height: image.height, pixels }
  }
  return {
    channelThreshold: CHANNEL_THRESHOLD,
    minimumPixels: MINIMUM_PIXELS,
    firstChangeMs: changes.length ? changes[0].ms : null,
    lastChangeMs: changes.length ? changes[changes.length - 1].ms : null,
    changes,
  }
}

export type ComparedCapture = { recording: Frame[]; actionStartedMs: number | null | undefined }

function signed(value: number) {
  return (value >= 0 ? "+" : "") + value.toFixed(1)
}

export async function comparisonSheet(captures: [ComparedCapture, ComparedCapture], count: number, atMs?: number[]) {
  const times = captures.map(({ recording, actionStartedMs }) => {
    const start = actionStartedMs ?? recording[0].ms
    return recording.map((frame) => frame.ms - start)
  })
  const end = Math.max(0, ...times.map((values) => values[values.length - 1]))
  let requested = atMs ?? [
    Math.min(...times.map((values) => values[0])),
    ...Array.from({ length: count - 1 }, (_, i) => (end * i) / (count - 2)),
  ]
  if (!atMs && times.every((values) => values.length === 1)) requested = [0]
  const width = 384
  const sizes = await Promise.all(captures.map(({ recording }) => imageSize(recording[0].data)))
  const height = Math.min(420, Math.max(...sizes.map((size) => Math.round((width * size.height) / size.width))))
  const rowHeight = height + 24
  const { canvas, ctx } = context(width * 2, 24 + rowHeight * requested.length)
  ctx.fillStyle = BACKGROUND
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  label(ctx, "Baseline", 8, 6)
  label(ctx, "Candidate", width + 8, 6)
  const pairs: Record<string, unknown>[] = []
  for (const [row, requestedMs] of requested.entries()) {
    const pair: Record<string, unknown> = { requestedMs: Math.round(requestedMs * 1000) / 1000 }
    for (const [column, side] of (["baseline", "candidate"] as const).entries()) {
      const values = times[column]
      const index = nearestIndex(values, requestedMs)
      const outsideRange = !(values[0] <= requestedMs && requestedMs <= values[values.length - 1])
      pair[side] = { frameIndex: index, elapsedMs: Math.round(values[index] * 1000) / 1000, outsideRange }
      const tile: Image = await loadImage(captures[column].recording[index].data)
      const scale = Math.min(1, width / tile.width, height / tile.height)
      const tileWidth = Math.round(tile.width * scale)
      const tileHeight = Math.round(tile.height * scale)
      const x = column * width
      const y = 24 + row * rowHeight
      ctx.drawImage(
        tile,
        x + Math.floor((width - tileWidth) / 2),
        y + Math.floor((height - tileHeight) / 2),
        tileWidth,
        tileHeight,
      )
      label(
        ctx,
        `Frame ${index}   ${signed(values[index])} ms${outsideRange ? " (nearest boundary)" : ""}`,
        x + 8,
        y + height + 4,
      )
    }
    pairs.push(pair)
  }
  return { image: await canvas.encode("jpeg", 85), pairs }
}

export type ViewportPanel = {
  viewport: { width: number; height: number }
  image?: Buffer
  frameIndex?: number
  findings?: number
}

export async function viewportSheet(panels: ViewportPanel[]) {
  const tiles = await Promise.all(
    panels.map(async (panel) => ({
      ...panel,
      tile: panel.image && (await loadImage(panel.image)),
    })),
  )
  const columns = Math.ceil(tiles.length / Math.ceil(tiles.length / 3))
  const gap = 12
  const header = 32
  const rows = Array.from({ length: Math.ceil(tiles.length / columns) }, (_, index) =>
    tiles.slice(index * columns, (index + 1) * columns),
  )
  const rowWidth = (row: typeof tiles) => row.reduce((sum, entry) => sum + Math.max(entry.tile?.width ?? 0, 240), 0)
  const rowHeight = (row: typeof tiles) => Math.max(40, ...row.map((entry) => entry.tile?.height ?? 0))
  const scale = Math.min(
    1,
    1720 / Math.max(...rows.map(rowWidth)),
    1500 / rows.reduce((sum, row) => sum + rowHeight(row), 0),
  )
  const width = (entry: (typeof tiles)[number]) => Math.max(216, Math.round((entry.tile?.width ?? 0) * scale))
  const height = (row: typeof tiles) => Math.max(40, Math.round(rowHeight(row) * scale))
  const { canvas, ctx } = context(
    gap + Math.max(...rows.map((row) => row.reduce((sum, entry) => sum + width(entry) + gap, 0))),
    gap + rows.reduce((sum, row) => sum + header + height(row) + gap, 0),
  )
  ctx.fillStyle = BACKGROUND
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  let y = gap
  for (const row of rows) {
    let x = gap
    for (const panel of row) {
      const { viewport, tile, frameIndex, findings } = panel
      const size = `${viewport.width} × ${viewport.height}`
      const summary = findings === undefined ? "" : `   ·   ${findings} finding${findings === 1 ? "" : "s"}`
      if (tile) {
        label(ctx, `#${frameIndex}    ${size}${summary}`, x, y + 6)
        const w = Math.max(1, Math.round(tile.width * scale))
        const h = Math.max(1, Math.round(tile.height * scale))
        ctx.drawImage(tile, x + Math.floor((width(panel) - w) / 2), y + header, w, h)
      } else {
        label(ctx, size, x, y + 6)
        label(ctx, "Unavailable", x, y + header)
      }
      x += width(panel) + gap
    }
    y += height(row) + header + gap
  }
  return canvas.encode("jpeg", 92)
}
