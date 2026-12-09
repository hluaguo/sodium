/**
 * Dot matrix patterns as data: every cell gets a phase (0–1 of one cycle), so the
 * whole loader runs as one CSS opacity keyframe with per-dot delays on the compositor.
 */

export type DotMatrixPattern = "spiral" | "orbit" | "columns" | "ripple" | "sweep" | "scan"
export type DotMatrixStatus = "loading" | "success" | "error"
export type DotMatrixSize = "sm" | "md" | "lg"

export const dotMatrixPatterns: DotMatrixPattern[] = ["spiral", "orbit", "columns", "ripple", "sweep", "scan"]

/** "trail": a bright head with a fading tail. "wave": a soft band that rises and falls. */
export const dotMatrixMotion: Record<DotMatrixPattern, "trail" | "wave"> = {
  spiral: "trail",
  orbit: "trail",
  columns: "trail",
  ripple: "wave",
  sweep: "wave",
  scan: "wave",
}

export type DotMatrixCell = {
  /** Fraction of the cycle at which this dot peaks; null for a dot that stays dim. */
  phase: number | null
  /** Lit when the matrix resolves into the success or error glyph. */
  success: boolean
  error: boolean
}

/** `sm` is a 3×3 grid for inline use; `md` and `lg` are 5×5. */
export const dotMatrixGridSize = (size: DotMatrixSize = "md") => (size === "sm" ? 3 : 5)

/** Cells in clockwise order around the edge of an n×n grid, starting top-left. */
function ring(n: number, inset = 0) {
  const last = n - 1 - inset
  const cells: [number, number][] = []
  for (let c = inset; c <= last; c++) cells.push([inset, c])
  for (let r = inset + 1; r <= last; r++) cells.push([r, last])
  for (let c = last - 1; c >= inset; c--) cells.push([last, c])
  for (let r = last - 1; r > inset; r--) cells.push([r, inset])
  return last === inset ? [[inset, inset] as [number, number]] : cells
}

function phases(pattern: DotMatrixPattern, n: number) {
  const grid: (number | null)[][] = Array.from({ length: n }, () => Array<number | null>(n).fill(null))
  const mid = (n - 1) / 2
  if (pattern === "spiral" || pattern === "orbit") {
    const path = pattern === "orbit" ? ring(n) : Array.from({ length: Math.ceil(n / 2) }, (_, i) => ring(n, i)).flat()
    path.forEach(([r, c], i) => (grid[r][c] = i / path.length))
    return grid
  }
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (pattern === "columns") grid[r][c] = (c % 2 === 0 ? n - 1 - r : r) / n
      else if (pattern === "ripple") grid[r][c] = (Math.abs(r - mid) + Math.abs(c - mid)) / (2 * mid + 1)
      else if (pattern === "sweep") grid[r][c] = (r + c) / (2 * n - 1)
      else grid[r][c] = r / n
    }
  }
  return grid
}

const glyphs: Record<number, Record<"success" | "error", [number, number][]>> = {
  3: {
    success: [
      [1, 0],
      [2, 1],
      [1, 2],
    ],
    error: [
      [0, 0],
      [0, 2],
      [1, 1],
      [2, 0],
      [2, 2],
    ],
  },
  5: {
    success: [
      [3, 0],
      [4, 1],
      [3, 2],
      [2, 3],
      [1, 4],
    ],
    error: [
      [0, 0],
      [1, 1],
      [2, 2],
      [3, 3],
      [4, 4],
      [0, 4],
      [1, 3],
      [3, 1],
      [4, 0],
    ],
  },
}

/** Row-major cells for one pattern on an n×n grid (n is 3 or 5). */
export function dotMatrixCells(pattern: DotMatrixPattern = "spiral", n = 5): DotMatrixCell[] {
  const grid = phases(pattern, n)
  const has = (list: [number, number][], r: number, c: number) => list.some(([gr, gc]) => gr === r && gc === c)
  const glyph = glyphs[n] ?? glyphs[5]
  return grid.flatMap((row, r) =>
    row.map((phase, c) => ({
      phase: phase === null ? null : Math.round(phase * 1000) / 1000,
      success: has(glyph.success, r, c),
      error: has(glyph.error, r, c),
    })),
  )
}
