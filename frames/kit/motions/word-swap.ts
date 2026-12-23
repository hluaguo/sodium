import { clamp, mix, type Motion } from "../shared/frame.ts"
import { ground, measure, props, set, soft } from "../shared/studio.ts"

const length = 8
const type = { font: "book", weight: 500, track: -1.6 } as const
const motion: Motion = {
  id: "word-swap",
  name: "Word Swap",
  layer: "Motions",
  description: "The start of a sentence stays put while its last word rolls over. Separate the endings with slashes.",
  tags: ["software", "type", "headline", "roll", "sentence", "serif", "loop", "website", "quiet", "list", "words", "landing page"],
  duration: length,
  poster: 0.42,
  defaults: props("A small press for", "novels / field guides / sheet music / cookbooks / novels", "#20352c", "#f3ead6", "#e8b04a"),
  samples: [
    [0.02, "Start the sentence"],
    [0.21, "Roll the first word"],
    [0.42, "Read the second"],
    [0.64, "Change it again"],
    [0.84, "Offer another"],
    [0.99, "Come back round"],
  ],
  cues: [0.2, 0.4, 0.6, 0.8].map((at, i) => ({ at, sound: "roll" as const, gain: 0.16, length: 0.3, pitch: i })),
  draw(c, t, p) {
    const words = p.subtitle.split("/").map((word) => word.trim()),
      steps = Math.max(1, words.length - 1),
      at = Math.min(0.99999, t) * steps,
      low = Math.floor(at),
      u = (at - low - 0.66) / 0.34,
      roll = soft(u),
      size = 88,
      lead = measure(c, p.title + " ", size, type),
      widths = words.map((word) => measure(c, word, size, type)),
      total = lead + Math.max(...widths),
      k = Math.min(1, 1400 / total),
      x = 800 - (total * k) / 2,
      y = 478
    ground(c, p.paper)
    c.save()
    c.translate(x, y)
    c.scale(k, k)
    set(c, p.title, 0, 0, size, p.ink, type)
    c.beginPath()
    c.rect(lead - 10, -88, 1700, 120)
    c.clip()
    for (const [i, word] of words.entries()) {
      const d = i - low - roll
      if (Math.abs(d) >= 1) continue
      c.globalAlpha = clamp(1.2 - Math.abs(d) * 1.4)
      c.save()
      c.translate(lead, d * 96)
      c.scale(1, mix(1, 0.6, Math.abs(d)))
      set(c, word, 0, 0, size, p.accent, { ...type, italic: true })
      c.restore()
    }
    c.restore()
  },
}
export default motion
