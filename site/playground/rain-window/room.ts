import { ink, layer, random, W, max, round, mod, cos, sin, floor, tau, ease, type Ctx } from "./art.ts"
import { harbour } from "./harbour.ts"
import { room, cat } from "./inside.ts"

export const railX = (p: number) => round(42 + 268 * p)
export const railY = 231
function glass(c: Ctx, x: number, t: number, frost: HTMLCanvasElement) {
  const { box, wash, poly, glow, oval } = ink(c)
  const r = random(12409)
  c.save()
  c.beginPath()
  c.rect(x + 6, 69, 335 - x, 293)
  c.clip()
  c.globalAlpha = 0.86
  c.drawImage(frost, 0, 0)
  box(x, 65, W, 309, wash(68, 362, ["#233965", "#336590", "#71b1c5", "#284465"]), 0.34)
  poly([x + 14, 66, x + 58, 66, x - 16, 357, x - 69, 357], "#c0dbef", 0.045)
  poly([x + 69, 66, x + 77, 66, x + 2, 357, x - 4, 357], "#def9ff", 0.039)
  glow(338, 190, 94, "#ffbf72", 0.18)
  for (const dx of [292, 306, 353]) box(dx, 72, dx === 306 ? 9 : 2, 290, "#ffd088", 0.061)
  box(x, 70, W, 39, wash(70, 109, ["#0b1427b7", "#10152a00"]))
  box(x, 327, W, 34, wash(327, 361, ["#0b142700", "#16213d99"]))
  for (let i = 0; i < 575; i++) {
    const xx = round(13 + x + r() * 298),
      base = r() * 291
    const a = r(),
      shift = r() * 9,
      slow = i % 23 === 0
    const moving = i < 21
    const phase = mod(shift + t, 9) / 9
    if (xx > 346) continue
    const b = phase * 2,
      s = ease(((b % 1) - 0.18) * 1.9)
    const y = round(70 + mod(base + (moving ? (floor(b) + s) * 145.5 : slow ? 5 * cos(phase * tau) : 0), 291))
    const dx = round(xx + (moving ? sin(phase * 13 + y / 24) * 1.5 : 0))
    const w = moving ? 2 : a > 0.945 ? 2 : a > 0.76 ? 1 : 0
    const h = moving ? 3 + round(Math.abs(s - 0.5) < 0.44 ? 2 : 0) : w === 2 ? 2 + (i % 2) : w
    if (moving) {
      const trail = 12 + 56 * Math.sin(s * Math.PI)
      for (let j = 1; j < trail; j++) {
        const k = round(dx + sin((y - j) / 10))
        box(k, y - j, 1, 1, "#b1e4ec", 0.27 * (1 - j / trail))
        box(k + 1, y - j, 1, 1, "#0b2654", 0.26 * (1 - j / trail))
      }
    }
    if (!w) {
      box(xx, y, 1, 1, "#b2e5f4", 0.28 + a * 0.56)
      box(xx, y - 1, 1, 1, "#142752", 0.47)
    } else {
      oval(dx, y, w, h, "#112546", 0.55)
      oval(dx, y + 1, w - 1, max(0, h - 1), "#749ebc", 0.68)
      box(dx - w + 1, y - h + 1, w, 1, "#ecfaff", 0.7)
      box(dx, y + h, w, 1, "#d2f8fb", 0.76)
      if (w > 1) box(dx - w + 1, y - h + 2, 1, 1, "#e7ffff", 0.66)
    }
  }
  c.restore()
}
function sash(c: Ctx, x: number) {
  const { box, shade, oval, line } = ink(c)
  const r = random(29927)
  box(x + 8, 69, 332 - x, 6, "#171629")
  box(x + 8, 75, 332 - x, 1, "#947273")
  box(x + 8, 350, 332 - x, 11, "#3a2130")
  box(x + 8, 350, 332 - x, 1, "#c68752")
  box(x + 8, 352, 332 - x, 2, "#804436")
  box(x + 8, 357, 332 - x, 1, "#b3623d")
  box(x - 9, 69, 20, 294, "#1b182e")
  box(x + 10, 70, 6, 289, shade(x + 10, x + 16, ["#1416348c", "#13112700"]))
  box(x - 7, 69, 15, 292, shade(x - 8, x + 7, ["#ffd17d", "#ad5637", "#67313a", "#693039", "#492538"]))
  box(x - 7, 70, 1, 289, "#e78e4d")
  box(x - 3, 70, 1, 286, "#562538")
  box(x + 4, 69, 1, 291, "#35192c")
  box(x + 6, 70, 1, 291, "#9e523e")
  for (let j = 0; j < 66; j++)
    box(x - 6 + 12 * r(), 69 + 260 * r(), 1, 5 + 26 * r(), j % 2 ? "#f3ad5c" : "#301632", 0.12)
  const y = railY
  box(x - 10, y - 37, 21, 75, "#1b1125")
  box(x - 9, y - 36, 19, 72, shade(x - 9, x + 9, ["#fff8bf", "#ffce6e", "#db8242", "#ffce6a", "#b35a35"]))
  box(x - 8, y - 36, 17, 1, "#fff4bc")
  box(x - 9, y + 35, 19, 1, "#542834")
  for (const a of [-30, 30]) {
    oval(x, y + a, 2, 2, "#6f3a33")
    box(x - 1, y + a - 1, 2, 1, "#ffe198")
  }
  box(x - 6, y - 24, 13, 49, "#ffe188")
  box(x - 6, y - 25, 13, 48, "#542732")
  box(x - 5, y - 23, 10, 43, shade(x - 5, x + 5, ["#31192a", "#1c182a", "#2d1d2c", "#b5673a"]))
  box(x - 8, y - 21, 1, 40, "#fffabe")
  for (let i = -1; i <= 1; i++) line(x - 1, y + i * 6, x + 2, y + i * 6, "#fbbb60", 1)
}
export function studio(c: Ctx, makeLayer = layer) {
  const outside = harbour(makeLayer),
    inside = room(makeLayer)
  c.imageSmoothingEnabled = false
  return (p: number, t: number, wake: number, wind: number) => {
    const x = railX(p)
    const frost = outside(c, t)
    glass(c, x, t, frost)
    sash(c, x)
    inside(c, t, wind)
    cat(c, t, Math.min(1, wake))
    c.globalAlpha = 1
  }
}
