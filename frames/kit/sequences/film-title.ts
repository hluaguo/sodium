import { mix, piece } from "../shared/frame.ts"
import { alpha, fitted, ground, pill, props, set, soft, step, wrapped } from "../shared/studio.ts"
import { sea } from "../shared/sea.ts"

const length = 10
const motion = piece({
  id: "film-title",
  name: "Film Title",
  layer: "Sequences",
  description: "Simulated water and low sun behind a title set small. Everything you see is lit, nothing is drawn.",
  tags: ["photographs", "cinema", "title", "opening", "sea", "water", "sunset", "shader", "simulation", "photoreal", "letterbox"],
  duration: length,
  poster: 0.7,
  fields: ["title", "subtitle", "ink", "paper"],
  defaults: props("High Tide", "", "#000000", "#fffaf2", "#fffaf2"),
  samples: [
    [0.05, "Open on water"],
    [0.18, "Bring the title in"],
    [0.36, "Follow the swell"],
    [0.55, "Hold the horizon"],
    [0.7, "Close the letters"],
    [0.94, "Leave the sea"],
  ],
  cues: [
    { at: 0, sound: "sweep", pitch: -18, length: 5, gain: 0.2, pan: -0.4, endPan: 0.3 },
    { at: 0.1, sound: "pad", note: 45, length: 7, gain: 0.26, room: 0.7 },
    { at: 0.45, sound: "sweep", pitch: -16, length: 4.6, gain: 0.18, pan: 0.4, endPan: -0.2 },
  ],
  draw(c, t, p) {
    const s = t * length
    if (!sea(c, s + 9)) ground(c, "#b8a9a6")
    alpha(c, step(s, 1, 3) - 0.999 * step(s, 9, 9.9), () => {
      const track = mix(8, 5, soft(s / 9))
      const room = (p.span ?? 1600) - 80,
        type = { font: "book", weight: 500, align: "center" } as const
      const scale = fitted(c, p.title, 42, room, { ...type, track }) / 42
      set(c, p.title, 800, 236, 42 * scale, p.ink, { ...type, track: track * scale })
      if (p.subtitle)
        for (const [i, line] of wrapped(c, p.subtitle, 27, Math.min(room, 800), { ...type, track: 0.6 }).entries())
          set(c, line, 800, 282 + i * 34, 27, p.ink, { ...type, track: 0.6 })
    })
    pill(c, 0, 0, 1600, 112, 0, p.paper)
    pill(c, 0, 788, 1600, 112, 0, p.paper)
  },
})
export default motion
