export type BentoShape = "standard" | "wide" | "tall" | "broad-tall"
export type BentoTracks = 1 | 2 | 6
export type BentoItemSpec = { shape?: BentoShape; compactTall?: boolean }
export type BentoTilePlacement = { column: number; width: number; row: number; height: number }

export function inferBentoShape(
  width: number,
  height: number,
  thresholds: {
    wideWidth?: number
    tallHeight?: number
    broadTallWidth?: number
  } = {},
): BentoShape {
  if (!(width > 0 && height > 0)) return "standard"
  if (height >= (thresholds.tallHeight ?? 250))
    return width >= (thresholds.broadTallWidth ?? 420) ? "broad-tall" : "tall"
  return width >= (thresholds.wideWidth ?? 410) ? "wide" : "standard"
}

export function tracksForWidth(
  containerWidth: number,
  maxColumns: 1 | 2 | 3 = 3,
  breakpoints: { twoColumns?: number; threeColumns?: number } = {},
): BentoTracks {
  if (maxColumns === 3 && containerWidth >= (breakpoints.threeColumns ?? 900)) return 6
  if (maxColumns >= 2 && containerWidth >= (breakpoints.twoColumns ?? 560)) return 2
  return 1
}

/** Keep both dimensions when a later observation discovers another requirement. */
export function promoteBentoShape(previous: BentoShape, measured: BentoShape): BentoShape {
  if (previous === measured || measured === "standard" || previous === "broad-tall") return previous
  if (previous === "standard") return measured
  return "broad-tall"
}

type Band = BentoTilePlacement[]

function row(widths: number[], height: number): Band {
  let column = 1
  return widths.map((width) => {
    const tile = { column, width, row: 1, height }
    column += width
    return tile
  })
}

// The tall card can occur anywhere in registry order. Keep the other cards in
// reading order and put the tall one on the side closest to its original slot.
function stack(tracks: number, across: number, tallIndex: number): Band {
  const width = tracks / (across + 1)
  const onLeft = tallIndex < across
  const tiles: Band = []
  for (let line = 1; line <= 2; line++) {
    for (let i = 0; i < across; i++) {
      tiles.push({ column: 1 + (i + Number(onLeft)) * width, width, row: line, height: 1 })
    }
  }
  tiles.splice(tallIndex, 0, { column: onLeft ? 1 : tracks - width + 1, width, row: 1, height: 2 })
  return tiles
}

function bands(tracks: 2 | 6): Band[] {
  const widths =
    tracks === 6
      ? [
          [2, 2, 2],
          [3, 3],
          [4, 2],
          [2, 4],
        ]
      : [[1, 1]]
  const patterns = widths.map((parts) => row(parts, 1))
  for (const across of tracks === 6 ? [1, 2] : [1]) {
    for (let i = 0; i <= 2 * across; i++) patterns.push(stack(tracks, across, i))
  }
  patterns.push(row([tracks / 2, tracks / 2], 2))
  if (tracks === 6) patterns.push(row([2, 2, 2], 2))
  patterns.push(row([tracks], 1), row([tracks], 2))
  return patterns
}

const patterns = { 2: bands(2), 6: bands(6) }

function penalty(item: BentoItemSpec, tile: BentoTilePlacement, tracks: number): number {
  const shape = item.shape ?? "standard"
  const wantsTall = shape === "tall" || shape === "broad-tall"
  // Prioritize readable height. In a mixed pair, giving the compact demo extra
  // space costs less than shrinking its tall neighbor into a single row.
  let heightCost = 0
  if (wantsTall && tile.height === 1) {
    // These shorter lists can fit a single row when a search mixes shapes.
    heightCost = item.compactTall ? 12 : 40
  } else if (!wantsTall && tile.height === 2) {
    heightCost = 16
  }
  const width = (tile.width / tracks) * 6
  const ideal = shape === "wide" ? 4 : shape === "broad-tall" ? 3 : 2
  const widthCost = (width - ideal) ** 2
  return heightCost + (shape === "wide" && width < ideal ? 2 * widthCost : widthCost)
}

/** Cheapest sequence of completely filled bands for each suffix of a family. */
export function packBento(items: readonly BentoItemSpec[], tracks: BentoTracks): BentoTilePlacement[] {
  if (tracks === 1) return items.map((_, i) => ({ column: 1, width: 1, row: i + 1, height: 1 }))
  const costs = Array.from({ length: items.length + 1 }, () => Infinity)
  const choices: Band[] = []
  costs[items.length] = 0
  for (let i = items.length - 1; i >= 0; i--) {
    for (const band of patterns[tracks]) {
      const end = i + band.length
      if (end > items.length) continue
      if (tracks === 6 && band.length === 1 && items.length > 1) continue
      if (
        tracks === 6 &&
        band.some((tile, j) => tile.width === 2 && tile.height === 2 && items[i + j].shape !== "tall")
      )
        continue
      // Prefer a tablet pair over two full-width rows, even for wide demos.
      let cost = costs[end] + (band.length === 1 ? 24 : 0)
      for (const [j, tile] of band.entries()) cost += penalty(items[i + j], tile, tracks)
      if (cost < costs[i]) {
        costs[i] = cost
        choices[i] = band
      }
    }
  }

  const tiles: BentoTilePlacement[] = []
  let nextRow = 1
  while (tiles.length < items.length) {
    const band = choices[tiles.length]
    for (const tile of band) tiles.push({ ...tile, row: nextRow + tile.row - 1 })
    nextRow += Math.max(...band.map((tile) => tile.row + tile.height - 1))
  }
  return tiles
}
