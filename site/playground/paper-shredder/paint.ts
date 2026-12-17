export const W = 432,
  H = 576,
  CX = 216,
  SLOT = 293,
  EXIT = 375,
  PW = 248,
  PH = 224
export type C = CanvasRenderingContext2D
export type Paint = string | CanvasGradient | CanvasPattern
export const { PI, cos, sin, abs, round, min, max, exp } = Math
export const TAU = PI * 2
export const clamp = (n: number) => max(0, min(n, 1))
export const ease = (n: number) => clamp(n) ** 2 * (3 - 2 * clamp(n))
export function rng(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export type PathFactory = (data: string) => Path2D
export function layer(canvas: (width: number, height: number) => HTMLCanvasElement, w: number, h: number, s: number) {
  const e = canvas(round(w * s), round(h * s))
  const c = e.getContext("2d")!
  c.scale(e.width / w, e.height / h)
  return c
}
export function line(c: C, x: number, y: number, X: number, Y: number, w: number, fill: Paint) {
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(X, Y)
  c.strokeStyle = fill
  c.lineWidth = w
  c.stroke()
}
export function linear(c: C, x: number, y: number, u: number, v: number, cols: (string | [number, string])[]) {
  const g = c.createLinearGradient(x, y, u, v)
  cols.forEach((z, i) => {
    if (typeof z === "string") g.addColorStop(i / (cols.length - 1), z)
    else g.addColorStop(z[0], z[1])
  })
  return g
}
export function hor(c: C, x: number, x1: number, ...cols: (string | [number, string])[]) {
  return linear(c, x, 0, x1, 0, cols)
}
export function ver(c: C, y: number, y1: number, ...cols: (string | [number, string])[]) {
  return linear(c, 0, y, 0, y1, cols)
}
function path(c: C, x: number, y: number, w: number, h: number, r: number | number[]) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
}
export function rect(
  c: C,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number | number[],
  p: Paint,
  stroke?: Paint,
  sw = 1,
) {
  path(c, x, y, w, h, r)
  c.fillStyle = p
  c.fill()
  if (stroke) {
    c.lineWidth = sw
    c.strokeStyle = stroke
    c.stroke()
  }
}
export function oval(c: C, x: number, y: number, rx: number, ry: number, p: Paint) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, 0, 0, TAU)
  c.fillStyle = p
  c.fill()
}
export function glow(c: C, x: number, y: number, a: number, b: number, col: string) {
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  g.addColorStop(0, col)
  g.addColorStop(1, col.slice(0, 7) + "00")
  c.save()
  c.translate(x, y)
  c.scale(a, b)
  c.fillStyle = g
  c.fillRect(-1, -1, 2, 2)
  c.restore()
}
export function cast(c: C, blur: number, x: number, y: number, col: string) {
  const s = c.getTransform().a
  c.shadowBlur = blur * s
  c.shadowOffsetX = x * s
  c.shadowOffsetY = y * s
  c.shadowColor = col
}
export function grain(c: C, g: number, seed = 4131) {
  const src = c.getImageData(0, 0, c.canvas.width, c.canvas.height),
    d = src.data,
    r = rng(seed)
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue
    const n = (r() + r() + r() - 1.5) * g
    d[i] += n
    d[i + 1] += n
    d[i + 2] += n
  }
  c.putImageData(src, 0, 0)
}
export const sans = '"Geist Variable",sans-serif',
  mono = '"Geist Mono Variable",monospace'
export function type(
  c: C,
  txt: string,
  x: number,
  y: number,
  font: string,
  color: Paint,
  align: CanvasTextAlign = "left",
  tracking = 0,
) {
  c.font = font
  c.fillStyle = color
  c.textAlign = align
  c.letterSpacing = tracking + "px"
  c.fillText(txt, x, y)
  c.letterSpacing = "0px"
}
