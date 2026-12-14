export type Glyph = readonly string[]
export type GlyphSymmetry = "none" | "horizontal" | "vertical" | "both"
export type GlyphTransform = "rotate" | "flipX" | "flipY" | "invert" | "left" | "right" | "up" | "down"
export type GlyphShape = "dot" | "square"
export const glyphMin = 3
export const glyphMax = 16

export function isGlyph(rows: unknown): rows is Glyph {
  if (!Array.isArray(rows) || rows.length < glyphMin || rows.length > glyphMax) return false
  for (const row of rows) {
    if (typeof row !== "string" || row.length !== rows.length || /[^.#]/.test(row)) return false
  }
  return true
}

function build(size: number, cell: (x: number, y: number) => boolean): Glyph {
  return Array.from({ length: size }, (_, y) =>
    Array.from({ length: size }, (_, x) => (cell(x, y) ? "#" : ".")).join(""),
  )
}

export function resizeGlyph(rows: Glyph, size: number): Glyph {
  if (!Number.isInteger(size) || size < glyphMin || size > glyphMax) throw new RangeError("Choose a size from 3 to 16.")
  const inset = Math.trunc((size - rows.length) / 2)
  return build(size, (x, y) => rows[y - inset]?.[x - inset] === "#")
}

export function blankGlyph(size = 7): Glyph {
  return resizeGlyph([], size)
}

export function transformGlyph(rows: Glyph, transform: GlyphTransform): Glyph {
  const n = rows.length
  return build(n, (x, y) => {
    switch (transform) {
      case "rotate":
        return rows[n - 1 - x][y] === "#"
      case "flipX":
        return rows[y][n - 1 - x] === "#"
      case "flipY":
        return rows[n - 1 - y][x] === "#"
      case "invert":
        return rows[y][x] !== "#"
      case "left":
        return rows[y][(x + 1) % n] === "#"
      case "right":
        return rows[y][(x + n - 1) % n] === "#"
      case "up":
        return rows[(y + 1) % n][x] === "#"
      case "down":
        return rows[(y + n - 1) % n][x] === "#"
    }
  })
}

export function glyphLine(
  rows: Glyph,
  from: number,
  to: number,
  filled: boolean,
  symmetry: GlyphSymmetry = "none",
): Glyph {
  const n = rows.length
  if (![from, to].every((pos) => Number.isInteger(pos) && pos >= 0 && pos < n * n)) return rows
  const next = rows.slice()
  const ink = filled ? "#" : "."
  let dirty = false
  const set = (x: number, y: number) => {
    const row = next[y]
    if (row[x] === ink) return
    next[y] = row.slice(0, x) + ink + row.slice(x + 1)
    dirty = true
  }
  const x0 = from % n
  const y0 = Math.floor(from / n)
  const dx = (to % n) - x0
  const dy = Math.floor(to / n) - y0
  const steps = Math.max(Math.abs(dx), Math.abs(dy), 1)
  for (let i = 0; i <= steps; i++) {
    const x = Math.round((x0 * steps + dx * i) / steps)
    const y = Math.round((y0 * steps + dy * i) / steps)
    set(x, y)
    if (symmetry === "horizontal" || symmetry === "both") set(n - 1 - x, y)
    if (symmetry === "vertical" || symmetry === "both") set(x, n - 1 - y)
    if (symmetry === "both") set(n - 1 - x, n - 1 - y)
  }
  return dirty ? next : rows
}

export function glyphPath(rows: Glyph, shape: GlyphShape = "dot"): string {
  let path = ""
  for (let y = 0; y < rows.length; y++) {
    for (let x = 0; x < rows[y].length; x++) {
      if (rows[y][x] !== "#") continue
      path +=
        shape === "square"
          ? `M${x * 10 + 1} ${y * 10 + 1}h8v8h-8z`
          : `M${x * 10 + 1} ${y * 10 + 5}a4 4 0 1 1 8 0a4 4 0 1 1-8 0z`
    }
  }
  return path
}

export function glyphSvg(rows: Glyph, shape: GlyphShape = "dot"): string {
  if (!isGlyph(rows)) throw new TypeError("Expected a square array of rows made of # and .")
  const side = rows.length * 10
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${side} ${side}" fill="currentColor"><path d="${glyphPath(rows, shape)}"/></svg>`
}
