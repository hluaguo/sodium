export type Surface = {
  scale: number
  canvas: (width: number, height: number) => HTMLCanvasElement
  path: (data?: string) => Path2D
}
export type C = CanvasRenderingContext2D & { makePath: Surface["path"] }
export type Ink = string | CanvasGradient | CanvasPattern
export type Sprite = { pic: HTMLCanvasElement; x: number; y: number; w: number; h: number }
export const { cos, sin, PI, abs, exp, min, max, sqrt, pow, floor, round, hypot } = Math
export const TAU = PI * 2,
  W = 432,
  H = 576
export const sans = '"Archivo Variable",sans-serif',
  mono = '"Geist Mono Variable",monospace',
  ui = '"Geist Variable",sans-serif'
export const sat = (t: number) => min(1, max(0, t))
export const mix = (a: number, b: number, f: number) => a + (b - a) * f
export function smooth(x: number) {
  const t = sat(x)
  return t * t * (3 - 2 * t)
}
export const step = (t: number, start: number, end: number) => smooth((t - start) / (end - start))
export function rand(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export function canvas(w: number, h: number, d: Surface) {
  const v = d.canvas(round(w * d.scale), round(h * d.scale))
  const c = Object.assign(v.getContext("2d")!, { makePath: d.path })
  c.scale(v.width / w, v.height / h)
  return c
}
export function sprite(d: Surface, x: number, y: number, w: number, h: number, paint: (c: C) => void): Sprite {
  const c = canvas(w, h, d)
  c.translate(-x, -y)
  paint(c)
  return { pic: c.canvas, x, y, w, h }
}
export function put(c: C, s: Sprite, x = 0, y = 0) {
  c.drawImage(s.pic, x + s.x, y + s.y, s.w, s.h)
}
export function cast(c: C, blur: number, x: number, y: number, color = "#37071380") {
  const d = hypot(c.getTransform().a, c.getTransform().b)
  c.shadowColor = color
  c.shadowBlur = d * blur
  c.shadowOffsetX = x * d
  c.shadowOffsetY = y * d
}
export function uncast(c: C) {
  c.shadowBlur = 0
  c.shadowOffsetX = 0
  c.shadowOffsetY = 0
  c.shadowColor = "transparent"
}
export function grad(c: C, x: number, y: number, u: number, v: number, ...colors: (string | [number, string])[]) {
  const g = c.createLinearGradient(x, y, u, v)
  colors.forEach((z, i) => (typeof z === "string" ? g.addColorStop(i / (colors.length - 1), z) : g.addColorStop(...z)))
  return g
}
export function radial(c: C, x: number, y: number, r: number, ...cols: string[]) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  cols.forEach((v, i) => g.addColorStop(i / (cols.length - 1), v))
  return g
}
export function oval(c: C, x: number, y: number, rx: number, ry: number, fill: Ink, a = 0) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, a, 0, TAU)
  c.fillStyle = fill
  c.fill()
}
export function pill(c: C, x: number, y: number, w: number, h: number, r: number, fill: Ink, edge?: Ink, lw = 1) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fillStyle = fill
  c.fill()
  if (edge) {
    c.strokeStyle = edge
    c.lineWidth = lw
    c.stroke()
  }
}
export function path(c: C, d: string | Path2D, fill?: Ink, edge?: Ink, w = 1) {
  const p = typeof d === "string" ? c.makePath(d) : d
  if (fill) {
    c.fillStyle = fill
    c.fill(p)
  }
  if (edge) {
    c.strokeStyle = edge
    c.lineWidth = w
    c.lineJoin = "round"
    c.lineCap = "round"
    c.stroke(p)
  }
}
export function stroke(c: C, p: string | Path2D, w: number, ink: Ink) {
  path(c, p, undefined, ink, w)
}
export function line(c: C, x: number, y: number, u: number, v: number, w: number, ink: Ink) {
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(u, v)
  c.strokeStyle = ink
  c.lineWidth = w
  c.lineCap = "round"
  c.stroke()
}
export function lettering(
  c: C,
  t: string,
  x: number,
  y: number,
  font: string,
  fill: Ink,
  space = 0,
  align: CanvasTextAlign = "center",
  outline = 0,
) {
  c.font = font
  c.fillStyle = fill
  c.textAlign = align
  c.textBaseline = "alphabetic"
  c.letterSpacing = space + "px"
  if (outline) {
    c.lineJoin = "round"
    c.lineWidth = outline
    c.strokeStyle = fill
    c.strokeText(t, x, y)
  }
  c.fillText(t, x, y)
  c.letterSpacing = "0px"
}
export function noise(c: C, size: number, seed = 592) {
  const { width: w, height: h } = c.canvas,
    m = c.getImageData(0, 0, w, h),
    a = m.data,
    r = rand(seed)
  for (let i = 0; i < a.length; i += 4) {
    if (a[i + 3] === 0) continue
    const n = (r() + r() - 1) * size
    a[i] += n
    a[i + 1] += n
    a[i + 2] += n
  }
  c.putImageData(m, 0, 0)
}
export function star(c: C, x: number, y: number, r: number, fill: Ink, angle = 0, b = 0.27, n = 4) {
  const p = c.makePath()
  for (let j = 0; j < n * 2; j++) {
    const f = angle + (j * PI) / n,
      R = j % 2 ? b * r : r
    p.lineTo(x + R * sin(f), y - R * cos(f))
  }
  p.closePath()
  path(c, p, fill)
}
export function ice(c: C, p: string | Path2D, w = 5) {
  c.save()
  c.translate(0.32 * w, 0.5 * w)
  stroke(c, p, w * 1.12, "#65260758")
  c.translate(-0.19 * w, -0.25 * w)
  stroke(c, p, w * 1.03, "#b96b32")
  c.translate(-0.13 * w, -0.25 * w)
  stroke(c, p, w, "#ffe7ba")
  c.translate(-0.07 * w, -0.12 * w)
  stroke(c, p, w * 0.83, "#fff9e7")
  c.translate(-0.09 * w, -0.13 * w)
  stroke(c, p, w * 0.34, "#ffffff")
  c.restore()
}
export function bean(c: C, x: number, y: number, r: number, a: string, b: string, z: string) {
  c.save()
  oval(c, x + r * 0.16, y + r * 0.32, r * 1.08, r, "#3409004a")
  oval(c, x, y, r, r, radial(c, x - r * 0.35, y - r * 0.44, r * 1.5, a, b, z))
  oval(c, x - r * 0.33, y - r * 0.45, r * 0.32, r * 0.16, "#ffffff9f", -0.48)
  oval(c, x - r * 0.49, y - r * 0.08, r * 0.065, r * 0.065, "#ffffffbd")
  c.restore()
}
