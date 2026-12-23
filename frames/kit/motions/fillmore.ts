import { clamp, mix, type Motion } from "../shared/frame.ts"
import { baked, ground, measure, props, set, sheet, soft } from "../shared/studio.ts"

const length = 10
const row = baked((text: string, ink: string) => {
  const lines = text.toUpperCase().split("/").map((line) => line.trim())
  return lines.map((line) => {
    const [canvas, c] = sheet(1200, 260),
      wide = measure(c, line, 300, { font: "slab" })
    c.scale(1190 / wide, 1)
    set(c, line, 0, 236, 300 * 0.98, ink, { font: "slab" })
    const data = c.getImageData(0, 0, 1200, 260).data
    let top = 260,
      base = 0
    for (let y = 0; y < 260; y++)
      for (let x = 0; x < 1200; x += 7)
        if (data[(y * 1200 + x) * 4 + 3] > 90) {
          top = Math.min(top, y)
          base = y + 1
        }
    return [canvas, top, base] as const
  })
})
const motion: Motion = {
  id: "fillmore",
  name: "Dance Hall",
  layer: "Motions",
  description: "Slab letters melted into the shape of a flame, in two inks picked to fight. The edges never stop breathing.",
  tags: ["posters", "psychedelic", "1967", "concert", "poster", "warped type", "loud", "big type", "music", "vibrating", "liquid", "colour"],
  duration: length,
  poster: 0.7,
  fields: ["title", "paper", "ink"],
  defaults: props("Velvet / Marmalade / Orchestra / Friday night", "", "#4a1a8c", "#ff8a1f", "#ff8a1f"),
  samples: [
    [0.03, "Light the flame"],
    [0.12, "Pour in the letters"],
    [0.28, "Swell the middle"],
    [0.5, "Bend every line"],
    [0.7, "Read it slowly"],
    [0.95, "Keep breathing"],
  ],
  cues: [0.01, 0.26, 0.51, 0.76].flatMap((at, i) => [
    { at, sound: "organ" as const, note: [45, 48, 43, 45][i], length: 2.6, gain: 0.2, room: 0.5 },
    { at: at + 0.06, sound: "fuzz" as const, note: [57, 60, 55, 52][i], length: 1.2, gain: 0.1 },
  ]),
  draw(c, t, p) {
    const s = t * length,
      rows = row(p.title, p.ink),
      n = rows.length,
      open = soft(s / 2.2)
    ground(c, p.paper)
    const edge = (v: number, side: number) => {
      const body = Math.sin(Math.PI * clamp(0.13 + v * 0.8)) ** 0.62
      return 800 + side * (mix(60, 690, open) * body + 26 * Math.sin(v * 7 + s * 1.1 + side)) + 60 * Math.sin(v * 3.4 + s * 0.55) * (1 - v)
    }
    const seam = (k: number, x: number) => {
      const v = k / n,
        a = (x - 800) / 700,
        dome = (1 - a * a) * mix(-52, 46, v),
        ripple = 26 * Math.sin(a * 5.2 + k * 1.9 + s * 1.25) + 13 * Math.sin(a * 11 - s * 0.9 + k)
      return 78 + v * 744 + dome + ripple * (k && k < n ? 1 : 0.7)
    }
    for (const [i, [art, top, base]] of rows.entries()) {
      const v = (i + 0.5) / n,
        [left, right] = [edge(v, -1), edge(v, 1)],
        cols = 420,
        w = (right - left) / cols
      for (let j = 0; j < cols; j++) {
        const x = left + j * w,
          y = seam(i, x) + 7,
          y2 = seam(i + 1, x) - 7
        if (y2 > y) c.drawImage(art, (j / cols) * 1200, top, 1200 / cols, base - top, x, y, w + 0.7, y2 - y)
      }
    }
  },
}
export default motion
