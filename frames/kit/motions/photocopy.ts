import { clamp, mix, type Motion } from "../shared/frame.ts"
import { baked, fbm, hash, noise, pixels, press, props, random, set, sheet, soft, type Pen } from "../shared/studio.ts"

const length = 8
const photo = baked(() =>
  pixels(1, (x, y) => {
    const v = y / 900,
      z = 1 / (Math.max(0.02, v - 0.3) + 0.06),
      water = v > 0.33,
      s = water ? noise(x * 0.0052 * z, z * 6) * 0.6 + 0.4 * noise(x * 0.016 * z, z * 13 + 4) : 0.62 + 0.3 * fbm(x / 240, y / 60),
      g = 0.5 * hash(x, y) + 0.5 * hash(x >> 1, y >> 1),
      k = soft((s - 0.33) * 2.7 + (g - 0.5) * 0.72)
    return [24, 29, 31].map((dark, i) => mix(dark, water ? [163, 176, 158][i] : [205, 196, 150][i], k))
  }),
)
const dirt = baked((ink: string) => {
  const [canvas, c] = sheet(),
    r = random(5)
  for (let i = 0; i < 900; i++) {
    c.fillStyle = r() > 0.5 ? ink : "#14181a"
    c.globalAlpha = 0.2 + 0.6 * r()
    const s = r() ** 6 * 7 + 0.6
    c.fillRect(r() * 1600, r() * 900, s, s * (0.4 + r()))
  }
  c.strokeStyle = ink
  for (let i = 0; i < 26; i++) {
    const x = r() * 1600,
      y = r() * 900
    c.globalAlpha = 0.12 + 0.3 * r()
    c.lineWidth = 0.6 + r()
    c.beginPath()
    c.moveTo(x, y)
    c.quadraticCurveTo(x + r() * 60 - 30, y + r() * 90, x + r() * 50 - 25, y + r() * 260)
    c.stroke()
  }
  return canvas
})
const rough = (draw: (c: Pen) => void) => {
  const [canvas, c] = sheet()
  draw(c)
  return press(canvas, 0.62, 13)
}
const faces = [
  { font: "condensed", size: 620, dy: 0 },
  { font: "book", size: 560, dy: -60, italic: true, weight: 400 },
  { font: "typewriter", size: 470, dy: -40 },
  { font: "condensed", size: 430, dy: 0 },
  { font: "book", size: 440, dy: 0, weight: 500 },
] as const
const word = baked((text: string, color: string, x: number, y: number, k: number, first: number) =>
  rough((c) => {
    let at = x
    for (const [i, letter] of [...text].entries()) {
      const face = faces[(i + first) % faces.length]
      c.save()
      c.translate(at, y + face.dy * k)
      c.rotate((hash(i, first) - 0.5) * 0.12)
      c.scale(1 + 0.4 * hash(i + 9, first), 1)
      at += set(c, letter, 0, 0, face.size * k, color, face) * (0.86 + 0.4 * hash(i, 4 + first))
      c.restore()
    }
  }),
)
const lines = ["the water comes back for", "everything you left on the", "sand. the chair. the radio.", "half a sentence. it does not", "ask. twice a day it reads", "the beach and twice a day", "it changes its mind and", "takes the page with it"]
const column = baked((ink: string, note: string) =>
  rough((c) => {
    for (const [i, line] of lines.entries()) {
      const italic = i % 4 === 2
      set(c, line, 1096 + (i % 3) * 17 - (i === 4 ? 70 : 0), 112 + i * (i > 4 ? 27 : 35), italic ? 33 : 26, ink, { font: italic ? "book" : "typewriter", italic, track: i === 5 ? 7 : -0.6 })
    }
    c.fillStyle = ink
    c.fillRect(150, 742, 430, 5)
    set(c, note, 150, 790, 44, ink, { font: "condensed", track: 3 })
  }),
)
const motion: Motion = {
  id: "photocopy",
  name: "Photocopy",
  layer: "Motions",
  description: "A 1994 magazine spread copied too many times. Type is cropped, crossed and allowed to be hard to read.",
  tags: ["posters", "1994", "grunge", "deconstructed", "magazine", "zine", "collage", "texture", "loud", "type", "experimental"],
  duration: length,
  poster: 0.62,
  fields: ["title", "subtitle", "ink", "accent"],
  defaults: props("high tide", "5.3 metres & rising", "#8fa79c", "#f0ead4", "#d9e04a"),
  samples: [
    [0.03, "Drop the page on the glass"],
    [0.2, "Shake the first pass"],
    [0.4, "Raise the second word"],
    [0.62, "Read what you can"],
    [0.82, "Slip a band"],
    [0.98, "Stop the machine"],
  ],
  cues: [
    { at: 0, sound: "static", length: 6, gain: 0.08 },
    ...Array.from({ length: 5 }, (_, i) => ({ at: 0.02 + i * 0.19, sound: (i % 2 ? "fuzz" : "kick") as "fuzz" | "kick", note: i % 2 ? 40 : undefined, gain: 0.3 })),
  ],
  draw(c, t, p) {
    const s = t * length,
      f = Math.floor(s * 7),
      shake = (n: number, a: number) => (hash(f, n) - 0.5) * a
    const [first, ...rest] = p.title.split(" "),
      second = rest.join("")
    c.drawImage(photo(), -20 + shake(1, 5), -14 + shake(2, 4) - s * 1.6, 1680, 954)
    c.globalCompositeOperation = "multiply"
    c.fillStyle = p.paper
    c.fillRect(0, 0, 832 + shake(9, 10), 900)
    c.globalCompositeOperation = "source-over"
    const top = word(first, p.ink, -60, 560, 1, 0)
    c.globalAlpha = 0.32
    c.drawImage(top, 26 + shake(3, 14), 16 + shake(4, 8))
    c.globalAlpha = 1
    c.drawImage(top, shake(5, 3), shake(6, 3))
    if (second) {
      c.globalCompositeOperation = "hard-light"
      c.drawImage(word(second, p.accent, 660, 846, 0.8, 3), shake(7, 4), mix(70, 0, soft(s / 5)) + shake(8, 3))
      c.globalCompositeOperation = "source-over"
    }
    c.drawImage(column(p.ink, p.subtitle), shake(10, 1.5), shake(11, 1.5))
    c.drawImage(dirt(p.ink), shake(12, 40), shake(13, 40))
    if (hash(f, 77) > 0.84) {
      const y = clamp(hash(f, 3)) * 800,
        k = c.canvas.height / 900
      c.globalAlpha = 0.5
      c.drawImage(c.canvas, 0, y * k, c.canvas.width, 54 * k, 24, y, 1600, 54)
    }
  },
}
export default motion
