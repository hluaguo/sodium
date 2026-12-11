export type MosaicRevealStatus = "loading" | "ready" | "error"

export type MosaicRevealOptions = {
  /** An image source may arrive later while the placeholder is showing. */
  src?: string
  /** Alternative text for the actual image. */
  alt: string
  /** External readiness gate; the image must also finish loading. Defaults to ready. */
  status?: MosaicRevealStatus
  columns?: number
  rows?: number
  onLoad?: () => void
  onError?: () => void
}

function gridCount(value: number | undefined, fallback: number, max: number) {
  return Math.max(2, Math.min(max, Math.round(Number.isFinite(value) ? value! : fallback)))
}

/** Deterministic, bounded wallpaper geometry; never samples or duplicates the user's image. */
export function mosaicGrid(columnCount?: number, rowCount?: number) {
  const columns = gridCount(columnCount, 12, 16)
  const rows = gridCount(rowCount, 8, 12)
  const tiles = Array.from({ length: columns * rows }, (_, index) => {
    const x = (index % columns) / (columns - 1)
    const y = Math.floor(index / columns) / (rows - 1)
    // A few flowing bands of luminance, with a deterministic tile-level variation.
    const wave = (Math.sin(Math.PI * 2 * (1.15 * x + 0.72 * y + 0.12 * Math.sin(y * Math.PI * 2))) + 1) / 2
    const variation = ((index * 53 + 17) % 89) / 88
    return {
      index,
      tone: Math.round((0.12 + 0.68 * wave + 0.13 * variation) * 100) / 100,
      rank: Math.min(11, Math.round(10 * (0.7 * x + 0.3 * y) + variation)),
    }
  })
  return { columns, rows, tiles }
}

/** Readiness is the intersection of application status and actual image loading. */
export function mosaicStatus(
  requested: MosaicRevealStatus | undefined,
  hasSource: boolean,
  actual: MosaicRevealStatus,
): MosaicRevealStatus {
  if (requested === "error" || actual === "error") return "error"
  if (!hasSource || requested === "loading" || actual === "loading") return "loading"
  return "ready"
}
