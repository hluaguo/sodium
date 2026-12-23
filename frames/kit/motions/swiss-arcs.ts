import { TAU, type Motion } from "../shared/frame.ts"
import { ground, props, set, soft } from "../shared/studio.ts"

const length = 9
const rings = [[42, 4.5, 3, 9], [56, 4.5, 13, 8], [56, 4.5, 26, 4], [74, 9, 6, 12], [74, 9, 22, 5], [101, 18, 0, 7], [101, 18, 11, 10], [146, 36, 4, 9], [146, 36, 18, 8], [227, 72, 9, 6], [227, 72, 21, 5]]
const motion: Motion = {
  id: "swiss-arcs",
  name: "Swiss Arcs",
  layer: "Motions",
  description: "One ink and one typeface. Arc widths double from ring to ring, and every ring turns by whole thirty-seconds of a circle.",
  tags: ["posters", "swiss", "international style", "1955", "grid", "poster", "concert", "geometric", "black and white", "modernist"],
  duration: length,
  poster: 0.6,
  fields: ["title", "subtitle", "paper", "ink"],
  defaults: props("high tide", "harbour hall / tuesday 22 february / 20.15", "#e8e8e4", "#111111", "#111111"),
  samples: [
    [0.02, "Set the rings"],
    [0.2, "Begin to turn"],
    [0.4, "Open the centre"],
    [0.6, "Pass alignment"],
    [0.8, "Slow the outer ring"],
    [0.98, "Stop on the grid"],
  ],
  cues: [0.02, 0.3, 0.52, 0.72, 0.95].map((at, i) => ({ at, sound: "strings" as const, note: 45 + [0, 7, 3, 10, 5][i], length: 1.6, gain: 0.2, room: 0.4 })),
  draw(c, t, p) {
    const turn = soft(t) * 4,
      unit = TAU / 32
    ground(c, p.paper)
    for (const [i, [r, w, from, span]] of rings.entries()) {
      const a = from + (i % 2 ? -1 : 1) * turn * (1 + (i % 3))
      c.strokeStyle = p.ink
      c.lineWidth = w * 2.56
      c.beginPath()
      c.arc(1236, 470, (r + w / 2) * 2.56, a * unit, (a + span) * unit)
      c.stroke()
    }
    const type = { font: "swiss", weight: 500 } as const
    set(c, p.title, 60, 120, 62, p.ink, { ...type, weight: 600, track: -2.6 })
    for (const [i, line] of p.subtitle.split("/").entries()) set(c, line.trim(), 60, 180 + i * 31, 24, p.ink, type)
    c.fillStyle = p.ink
    c.fillRect(60, 736, 330, 3)
    for (const [i, [name, value]] of [["neap", "3.1 m"], ["spring", "4.6 m"], ["king", "5.3 m"]].entries()) {
      set(c, name, 60, 774 + i * 32, 24, p.ink, type)
      set(c, value, 390, 774 + i * 32, 24, p.ink, { ...type, align: "right" })
    }
  },
}
export default motion
