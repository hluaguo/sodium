import { createCanvas, loadImage, type Canvas, type Image, type SKRSContext2D } from "@napi-rs/canvas"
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

export async function cropFrames(frames: Frame[], crop: Crop): Promise<Frame[]> {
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

function readPixels(image: Image) {
  const { ctx } = context(image.width, image.height)
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(image, 0, 0)
  return ctx.getImageData(0, 0, image.width, image.height)
}

function pixelChanged(a: Uint8ClampedArray, b: Uint8ClampedArray, i: number) {
  return (
    Math.abs(a[i] - b[i]) > CHANNEL_THRESHOLD ||
    Math.abs(a[i + 1] - b[i + 1]) > CHANNEL_THRESHOLD ||
    Math.abs(a[i + 2] - b[i + 2]) > CHANNEL_THRESHOLD
  )
}

export type VisualChange = { frameIndex: number; ms: number; changedPixels: number }

export async function visualMotion(recording: Frame[]) {
  let previous: { width: number; height: number; pixels: Uint8ClampedArray } | null = null
  const changes: VisualChange[] = []
  for (const [index, { ms, data }] of recording.entries()) {
    const image = await loadImage(data)
    const pixels = readPixels(image).data
    if (previous && previous.width === image.width && previous.height === image.height) {
      let changed = 0
      for (let i = 0; i < pixels.length; i += 4) if (pixelChanged(pixels, previous.pixels, i)) changed++
      if (changed >= MINIMUM_PIXELS) changes.push({ frameIndex: index, ms, changedPixels: changed })
    }
    previous = { width: image.width, height: image.height, pixels }
  }
  return {
    channelThreshold: CHANNEL_THRESHOLD,
    minimumPixels: MINIMUM_PIXELS,
    firstChangeMs: changes.length ? changes[0].ms : null,
    lastChangeMs: changes.length ? changes[changes.length - 1].ms : null,
    ...(changes.length
      ? { peak: changes.reduce((peak, change) => (change.changedPixels > peak.changedPixels ? change : peak)) }
      : {}),
    changes,
  }
}

export type ComparedCapture = { recording: Frame[]; actionStartedMs: number | null | undefined }

type Size = { width: number; height: number }
type PixelDiff =
  | { sizeMismatch: true; baselineSize: Size; candidateSize: Size }
  | {
      changedPixels: number
      changedPercent: number
      identical: boolean
      diffBounds: (Size & { x: number; y: number }) | null
    }

function comparePixels(baseline: Image, candidate: Image, showDiff: boolean): { pixelDiff: PixelDiff; tile?: Canvas } {
  const { width, height } = baseline
  if (width !== candidate.width || height !== candidate.height) {
    return {
      pixelDiff: {
        sizeMismatch: true,
        baselineSize: { width, height },
        candidateSize: { width: candidate.width, height: candidate.height },
      },
    }
  }
  const before = readPixels(baseline).data
  const pixels = readPixels(candidate)
  const after = pixels.data
  let changedPixels = 0
  let left = width
  let top = height
  let right = 0
  let bottom = 0
  for (let i = 0; i < after.length; i += 4) {
    const changed = pixelChanged(before, after, i)
    if (changed) {
      const x = (i / 4) % width
      const y = Math.floor(i / 4 / width)
      changedPixels++
      left = Math.min(left, x)
      top = Math.min(top, y)
      right = Math.max(right, x)
      bottom = y
    }
    if (showDiff) {
      const dim = 0.3 * (0.2126 * after[i] + 0.7152 * after[i + 1] + 0.0722 * after[i + 2])
      after[i] = changed ? 255 : dim
      after[i + 1] = changed ? 46 : dim
      after[i + 2] = changed ? 99 : dim
      after[i + 3] = 255
    }
  }
  const identical = changedPixels < MINIMUM_PIXELS
  const pixelDiff = {
    changedPixels,
    changedPercent: Math.round((changedPixels / (width * height)) * 10000) / 100,
    identical,
    diffBounds: identical ? null : { x: left, y: top, width: right - left + 1, height: bottom - top + 1 },
  }
  if (!showDiff) return { pixelDiff }
  const { canvas, ctx } = context(width, height)
  ctx.putImageData(pixels, 0, 0)
  return { pixelDiff, tile: canvas }
}

function signed(value: number) {
  return (value >= 0 ? "+" : "") + value.toFixed(1)
}

function comparisonCanvas(tiles: Image[], rows: number, showDiff: boolean) {
  const width = 384
  const height = Math.min(420, Math.max(...tiles.map((tile) => Math.round((width * tile.height) / tile.width))))
  const rowHeight = height + 24
  const { canvas, ctx } = context(width * (showDiff ? 3 : 2), 24 + rowHeight * rows)
  ctx.fillStyle = BACKGROUND
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  label(ctx, "Baseline", 8, 6)
  label(ctx, "Candidate", width + 8, 6)
  if (showDiff) label(ctx, "Diff", width * 2 + 8, 6)
  function drawTile(tile: Image | Canvas | undefined, column: number, row: number, caption: string) {
    const y = 24 + row * rowHeight
    label(ctx, caption, column * width + 8, y + height + 4)
    if (!tile) return
    const scale = Math.min(1, width / tile.width, height / tile.height)
    const tileWidth = Math.round(tile.width * scale)
    const tileHeight = Math.round(tile.height * scale)
    ctx.drawImage(
      tile,
      column * width + Math.floor((width - tileWidth) / 2),
      y + Math.floor((height - tileHeight) / 2),
      tileWidth,
      tileHeight,
    )
  }
  return { canvas, drawTile }
}

export async function comparisonSheet(
  captures: [ComparedCapture, ComparedCapture],
  count: number,
  atMs?: number[],
  showDiff = false,
  includeImage = true,
) {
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
  const tiles = await Promise.all(captures.map(({ recording }) => loadImage(recording[0].data)))
  const indices = [0, 0]
  const sheet = includeImage ? comparisonCanvas(tiles, requested.length, showDiff) : undefined
  const pairs = []
  for (const [row, requestedMs] of requested.entries()) {
    const frames = []
    for (const column of [0, 1]) {
      const values = times[column]
      const index = nearestIndex(values, requestedMs)
      const outsideRange = !(values[0] <= requestedMs && requestedMs <= values[values.length - 1])
      frames.push({ frameIndex: index, elapsedMs: Math.round(values[index] * 1000) / 1000, outsideRange })
      if (indices[column] !== index) {
        tiles[column] = await loadImage(captures[column].recording[index].data)
        indices[column] = index
      }
      sheet?.drawTile(
        tiles[column],
        column,
        row,
        `Frame ${index}   ${signed(values[index])} ms${outsideRange ? " (nearest boundary)" : ""}`,
      )
    }
    const { pixelDiff, tile } = comparePixels(tiles[0], tiles[1], showDiff && includeImage)
    if (showDiff && sheet) {
      const summary =
        "sizeMismatch" in pixelDiff
          ? "Size mismatch"
          : pixelDiff.identical
            ? "Identical"
            : `${pixelDiff.changedPercent}% changed (${pixelDiff.changedPixels} px)`
      sheet.drawTile(tile, 2, row, summary)
    }
    pairs.push({
      requestedMs: Math.round(requestedMs * 1000) / 1000,
      baseline: frames[0],
      candidate: frames[1],
      pixelDiff,
    })
  }
  return { image: await sheet?.canvas.encode("jpeg", 85), pairs }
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
