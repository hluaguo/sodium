export type Ctx = CanvasRenderingContext2D
export const W = 360,
  H = 480,
  tau = Math.PI * 2
export const { cos, sin, floor, round, max, min, abs, sqrt } = Math
export const clamp = (n: number) => min(1, max(0, n))
export const ease = (v: number) => clamp(v) ** 2 * (3 - 2 * clamp(v))
export const mix = (a: number, b: number, v: number) => a + (b - a) * v
export const mod = (n: number, k: number) => n - k * floor(n / k)
export function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export function layer() {
  const canvas = document.createElement("canvas")
  canvas.width = W
  canvas.height = H
  const c = canvas.getContext("2d")!
  c.imageSmoothingEnabled = false
  return c
}
export function ink(c: Ctx) {
  function box(x: number, y: number, w: number, h: number, col: string | CanvasGradient, a = 1) {
    c.globalAlpha = a
    c.fillStyle = col
    c.fillRect(round(x), round(y), round(w), round(h))
  }
  function line(x: number, y: number, X: number, Y: number, col: string, s = 1, a = 1) {
    let i = round(x),
      j = round(y)
    const u = round(X),
      v = round(Y),
      dx = abs(u - i),
      dy = -abs(v - j),
      sx = i < u ? 1 : -1,
      sy = j < v ? 1 : -1
    c.globalAlpha = a
    c.fillStyle = col
    let e = dx + dy
    for (;;) {
      c.fillRect(i, j, s, s)
      if (i === u && j === v) break
      const b = 2 * e
      if (b >= dy) {
        e += dy
        i += sx
      }
      if (b <= dx) {
        e += dx
        j += sy
      }
    }
  }
  function oval(x: number, y: number, rx: number, ry: number, col: string | CanvasGradient, a = 1) {
    const h = round(ry)
    for (let d = -h; d <= h; d++) {
      const r = round(rx * sqrt(1 - (d / (h + 0.28)) ** 2))
      box(x - r, y + d, 2 * r + 1, 1, col, a)
    }
  }
  function poly(v: number[], col: string | CanvasGradient, a = 1) {
    let t = Infinity,
      b = -Infinity
    for (let i = 1; i < v.length; i += 2) {
      t = min(t, v[i])
      b = max(b, v[i])
    }
    for (let y = floor(t); y <= b; y++) {
      const xs: number[] = []
      for (let i = 0; i < v.length; i += 2) {
        const j = (i + 2) % v.length
        if ((v[i + 1] <= y && v[j + 1] > y) || (v[i + 1] > y && v[j + 1] <= y))
          xs.push(round(mix(v[i], v[j], (y - v[i + 1]) / (v[j + 1] - v[i + 1]))))
      }
      xs.sort((l, r) => l - r)
      for (let i = 0; i + 1 < xs.length; i += 2) box(xs[i], y, xs[i + 1] - xs[i] + 1, 1, col, a)
    }
  }
  function glow(x: number, y: number, r: number, col: string, a = 1) {
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, col)
    g.addColorStop(0.34, col + "82")
    g.addColorStop(1, col + "00")
    box(x - r, y - r, r * 2 + 1, r * 2 + 1, g, a)
  }
  function wash(y: number, end: number, cols: string[]) {
    const g = c.createLinearGradient(0, y, 0, end)
    cols.forEach((col, i) => g.addColorStop(i / (cols.length - 1), col))
    return g
  }
  function shade(x: number, end: number, cols: string[]) {
    const g = c.createLinearGradient(x, 0, end, 0)
    cols.forEach((col, i) => g.addColorStop(i / (cols.length - 1), col))
    return g
  }
  return { box, line, oval, poly, glow, wash, shade }
}
