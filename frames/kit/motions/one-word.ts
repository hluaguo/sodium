import { clamp, piece } from "../shared/frame.ts"
import { ground, measure, props, set } from "../shared/studio.ts"

const length = 6
const looks = [
  ["#f3f0e6", "#111111", { font: "swiss", weight: 800, track: -20 }],
  ["#ff5c8a", "#5b0a2c", { font: "slab" }],
  ["#0f3d3e", "#e6f2c4", { font: "book", weight: 500, italic: true, track: -10 }],
  ["#f7c948", "#1c1c84", { font: "condensed" }],
  ["#1c1c84", "#f3f0e6", { font: "geometric", weight: 500, track: -10 }],
  ["#e9e4ff", "#3b1d8f", { font: "display", weight: 900, track: -14 }],
  ["#111111", "#f3f0e6", { font: "swiss", weight: 800, track: -20 }],
] as const
const motion = piece({
  id: "one-word",
  name: "One Word",
  layer: "Motions",
  description: "One word a beat, as big as the frame allows. Every word changes its colours and its typeface.",
  tags: ["posters", "loud", "big type", "kinetic", "beat", "launch", "promo", "statement", "colour", "cut", "music", "modern"],
  duration: length,
  poster: 0.4,
  fields: ["title"],
  defaults: props("Your / next / film / starts / with / one / word.", "", "#f3f0e6", "#111111", "#111111"),
  samples: [
    [0.03, "Say the first"],
    [0.2, "Cut on the beat"],
    [0.34, "Change the face"],
    [0.5, "Change the colour"],
    [0.75, "Keep the pace"],
    [0.95, "Land the last word"],
  ],
  cues: Array.from({ length: 7 }, (_, i) => ({ at: (i * 0.75) / length, sound: (i % 2 ? "snare" : "kick") as "snare" | "kick", gain: 0.5 })),
  draw(c, t, p) {
    const words = p.title.split("/").map((word) => word.trim()),
      beat = (length - 0.75) / words.length,
      s = t * length,
      i = Math.min(words.length - 1, Math.floor(s / beat)),
      u = clamp((s - i * beat) / 0.24),
      last = i === words.length - 1,
      [paper, ink, face] = looks[last ? 6 : i % 6],
      word = words[i],
      wide = measure(c, word, 200, { ...face, track: ((face as { track?: number }).track ?? 0) / 2.5 }),
      size = Math.min(720, (200 * ((p.span ?? 1600) - 100)) / wide),
      kick = 1 + 0.07 * (1 - u) ** 3
    ground(c, paper)
    c.translate(800, 450)
    c.scale(kick, kick)
    set(c, word, 0, size * 0.33, size, ink, { ...face, align: "center", track: (((face as { track?: number }).track ?? 0) * size) / 500 })
  },
})
export default motion
