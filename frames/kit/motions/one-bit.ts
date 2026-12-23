import { TAU, clamp, mix, type Motion } from "../shared/frame.ts"
import { fonts } from "../shared/fonts.ts"
import { baked, fbm, hash, noise, props, rgb, sheet, soft } from "../shared/studio.ts"

const length = 10
const w = 512,
  h = 288
const screen = baked(() => sheet(w, h))
const X = 22,
  Y = 31,
  ww = 364,
  hh = 214,
  horizon = 112
const night = baked((step: number) => {
  const q = step / 10,
    [, g] = sheet(1, 1)
  const image = g.createImageData(ww, hh),
    error = new Float32Array((ww + 2) * (hh + 1))
  for (let y = 0; y < hh; y++)
    for (let x = 0; x < ww; x++) {
      const r = Math.hypot(x - 238, y - 66)
      let v: number
      if (y < horizon) {
        v = 0.07 + 0.36 * (y / horizon) ** 2.2 + 0.36 * Math.exp(-Math.max(0, r - 26) / 26)
        v += 0.36 * clamp((fbm((x + q * 2) / 64, y / 15 + 4) - 0.5) * 4) * (y / horizon)
        if (r < 26) v = 0.99 - 0.36 * clamp((fbm(x / 11 + 3, y / 11) - 0.45) * 4)
        else if (hash(x, y) > 0.9965 && y < 74) v = 1
      } else {
        const d = (y - horizon) / (hh - horizon),
          z = 1 / (d + 0.045),
          chop = noise(x * 0.01024 * z + q * 0.7, z * 7.2 - q * 1.5) + 0.5 * noise(x * 0.0272 * z - q, z * 15 + q * 2)
        v = 0.08 + 0.2 * (1 - d) + clamp((chop - 0.72) * 4.6) * (0.16 + 1.05 * Math.exp(-(((x - 238) / (16 + 90 * d)) ** 2))) * (1 - 0.2 * d)
      }
      const i = y * (ww + 2) + x + 1,
        sum = v + error[i],
        on = sum > 0.5 ? 1 : 0,
        e = (sum - on) / 8,
        below = i + ww + 2
      error[i + 1] += e
      error[i + 2] += e
      if (y < hh - 1) for (const k of [-1, 0, 1]) error[below + k] += e
      image.data.set([on * 255, on * 255, on * 255, 255], (y * ww + x) * 4)
    }
  return image
})
const cursor = ["X", "XX", "X.X", "X..X", "X...X", "X....X", "X.....X", "X......X", "X.......X", "X.....XXXXX", "X..X..X", "X.X X..X", "XX  X..X", "X    X..X", "     X..X", "      XX"]
const motion: Motion = {
  id: "one-bit",
  name: "One Bit",
  layer: "Motions",
  description: "A 1984 desktop with two tones and no grey. Moonlight is dithered live into the window while a pointer finds the tide.",
  tags: ["old screens", "photographs", "1984", "macintosh", "dither", "pixel", "desktop", "window", "black and white", "retro", "interface", "dense"],
  duration: length,
  poster: 0.62,
  timing: { fps: 30, marks: { point: 1, rest: 3 } },
  fields: ["title", "subtitle", "paper", "ink"],
  defaults: props("High Tide", "14:38", "#eeeee8", "#121214", "#121214"),
  samples: [
    [0.02, "Open the desktop"],
    [0.18, "Move the pointer"],
    [0.31, "Rest on the graph"],
    [0.5, "Pass a cloud"],
    [0.62, "Read the hour"],
    [0.96, "Hold the night"],
  ],
  cues: [
    { at: 0.02, sound: "arcade", note: 60, gain: 0.2 },
    { at: 0.3, sound: "tick", gain: 0.5 },
  ],
  draw(c, t, p) {
    const s = t * length,
      [canvas, g] = screen()
    const image = night(Math.floor(s * 10))
    const box = (x: number, y: number, a: number, b: number, dark: boolean) => {
      g.fillStyle = dark ? "#000" : "#fff"
      g.fillRect(x, y, a, b)
    }
    const text = (value: string, x: number, y: number, size = 8) => {
      g.font = size + "px " + fonts.pixel
      g.fillStyle = "#000"
      g.textBaseline = "alphabetic"
      g.fillText(value, x, y)
    }
    box(0, 0, w, h, false)
    for (let y = 0; y < h; y++) for (let x = y % 2; x < w; x += 2) box(x, y, 1, 1, true)
    box(0, 0, w, 15, false)
    box(0, 15, w, 1, true)
    for (const [value, x] of [["Tide", 10], ["File", 46], ["Edit", 78], ["Harbour", 112], ["19:06", w - 40]] as const) text(value, x, 11)
    const pane = (x: number, y: number, a: number, b: number, name: string) => {
      box(x + 2, y + 2, a, b, true)
      box(x, y, a, b, true)
      box(x + 1, y + 1, a - 2, b - 2, false)
      box(x, y + 13, a, 1, true)
      for (let i = 0; i < 5; i++) box(x + 3, y + 3 + i * 2, a - 6, 1, true)
      g.font = "8px " + fonts.pixel
      const m = Math.ceil(g.measureText(name).width) + 10,
        at = x + ((a - m) >> 1)
      box(at, y + 1, m, 12, false)
      box(x + 8, y + 2, 11, 11, false)
      box(x + 9, y + 3, 9, 9, true)
      box(x + 10, y + 4, 7, 7, false)
      text(name, at + 5, y + 10)
    }
    pane(X - 1, Y - 14, ww + 2, hh + 15, p.title.slice(0, 28))
    g.putImageData(image, X, Y)
    const a = 300,
      b = 160
    pane(a, b, 184, 106, "Saltby")
    text("High water", a + 12, b + 31)
    text(p.subtitle, a + 12, b + 58, 16)
    text("5.3 m", a + 130, b + 56)
    box(a + 12, b + 72, 160, 1, true)
    for (let x = 0; x < 160; x++) box(a + 12 + x, Math.round(b + 85 - 9 * Math.sin((x / 160) * TAU * 1.5 - 0.8)), 1, 2, true)
    const mark = Math.round(a + 12 + ((s * 9) % 160))
    for (let y = b + 74; y < b + 99; y += 2) box(mark, y, 1, 1, true)
    const move = soft((s - 1) / 2),
      mx = Math.round(mix(430, a + 92, move)),
      my = Math.round(mix(60, b + 84, move))
    for (const [j, row] of cursor.entries()) for (const [i, v] of [...row].entries()) if (v !== " ") box(mx + i, my + j, 1, 1, v === "X")
    const all = g.getImageData(0, 0, w, h),
      light = rgb(p.paper),
      dark = rgb(p.ink)
    for (let i = 0; i < all.data.length; i += 4) all.data.set(all.data[i] > 128 ? light : dark, i)
    g.putImageData(all, 0, 0)
    c.imageSmoothingEnabled = false
    c.drawImage(canvas, 0, 0, 1600, 900)
  },
}
export default motion
