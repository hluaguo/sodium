import { type Motion } from "../shared/frame.ts"
import { baked, fitted, ground, hash, multiply, pixels, press, props, rgb, rule, set, shade, sheet, step } from "../shared/studio.ts"

const length = 9
const X = 552,
  W = 496,
  top = 88,
  tall = 724
const paper = baked((color: string) => {
  const base = rgb(color)
  return pixels(0.5, (x, y) => base.map((v) => v + 9 * (hash(x, y) - 0.5) - 10 * Math.max(0, Math.sin(y / 97 + x / 410))))
})
const face = { slab: { font: "slab" }, tall: { font: "condensed" }, roman: { font: "fell" }, italic: { font: "fell", italic: true } } as const
const lines = (title: string, subtitle: string) =>
  [
    ["ASSEMBLY ROOMS, CALDER STREET", "roman", 21, 0.9], ["", "rule", 0, 1], ["ONE NIGHT ONLY", "tall", 62, 1], ["the celebrated", "italic", 25, 0.4],
    [title.toUpperCase(), "slab", 96, 1], ["with upwards of", "italic", 23, 0.36], ["FORTY PAPER LANTERNS", "tall", 78, 1], ["", "rule", 0, 1],
    ["SHADOW THEATRE", "slab", 50, 1], ["Hot chestnuts, a singing saw, two performing", "roman", 24, 1], ["geese and a balloon ascent, wind permitting", "roman", 24, 1],
    [subtitle.toUpperCase(), "tall", 88, 1], ["Doors at seven. Carriages at eleven.", "italic", 27, 0.86], ["", "rule", 0, 1], ["Sixpence. Children in arms go free", "roman", 22, 0.7],
  ] as const
const bill = baked((ink: string, accent: string, title: string, subtitle: string) => {
  const items = lines(title, subtitle)
  let y = top + 28
  return items.map(([text, kind, size, width], i) => {
    const [canvas, c] = sheet()
    if (kind === "rule") {
      rule(c, X + 38, y + 11, X + W - 38, y + 11, ink, 4)
      rule(c, X + 38, y + 17, X + W - 38, y + 17, ink, 1.2)
      y += 24
    } else {
      const type = face[kind],
        fit = fitted(c, text, 400, (W - 76) * width, type),
        drawn = Math.min(fit, size)
      const stretch = width === 1 && kind !== "roman" ? (W - 76) / ((W - 76) * (drawn / fit)) : 1
      y += drawn * (kind === "slab" ? 0.86 : 0.88) + 7
      c.translate(800, y)
      c.scale(stretch, 1)
      set(c, text, 0, 0, drawn, i === 4 || i === 11 ? accent : ink, { ...type, align: "center" })
      y += kind === "roman" || kind === "italic" ? 7 : 5
    }
    return press(canvas, kind === "slab" || kind === "tall" ? 0.5 : 0.24, i + 2)
  })
})
const motion: Motion = {
  id: "playbill",
  name: "Playbill",
  layer: "Motions",
  description: "Whatever wood type was in the drawer, set to one width. Each line of the bill drops in with its own thump of the press.",
  tags: ["old print", "1880", "victorian", "wood type", "letterpress", "poster", "theatre", "circus", "slab", "typography", "print"],
  duration: length,
  poster: 0.9,
  defaults: props("Night Market", "Saturday 9 May", "#ecdfc2", "#231d18", "#a8321f"),
  samples: [
    [0.03, "Pin the blank sheet"],
    [0.2, "Set the first lines"],
    [0.36, "Drop the headline"],
    [0.55, "Add the acts"],
    [0.72, "Print the date"],
    [0.92, "Read the bill"],
  ],
  cues: Array.from({ length: 15 }, (_, i) => ({ at: (0.6 + i * 0.42) / length, sound: "press" as const, pitch: -11 + (i % 4), gain: 0.4 })),
  draw(c, t, p) {
    const s = t * length
    ground(c, "#c9c6bd")
    shade(c, "#3a342a55", 26, 12, () => {
      c.fillStyle = p.paper
      c.fillRect(X, top, W, tall)
    })
    c.save()
    c.beginPath()
    c.rect(X, top, W, tall)
    c.clip()
    c.drawImage(paper(p.paper), 0, 0, 1600, 900)
    c.restore()
    multiply(c, () => {
      for (const [i, line] of bill(p.ink, p.accent, p.title, p.subtitle).entries()) {
        const u = step(s, 0.52 + i * 0.42, 0.6 + i * 0.42)
        if (!u) break
        c.globalAlpha = u
        c.drawImage(line, 0, 0)
      }
    })
  },
}
export default motion
