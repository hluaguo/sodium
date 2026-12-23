import { mix, type Motion } from "../shared/frame.ts"
import { clock, disc, ground, props, set, soft } from "../shared/studio.ts"

const length = 8
const motion: Motion = {
  id: "waterline",
  name: "Waterline",
  layer: "Motions",
  description: "Two flat colours and one small number. The number rides the edge between them as the level climbs.",
  tags: ["charts", "number", "counter", "flat", "colour", "level", "metric", "chart", "minimal", "launch"],
  duration: length,
  poster: 0.62,
  timing: { fps: 60, marks: { rise: 0.8, crest: 6 } },
  defaults: props("5.3 m", "14:38", "#e9e4f7", "#2b22a8", "#ff6a4d"),
  samples: [
    [0.06, "Start low"],
    [0.26, "Begin to climb"],
    [0.42, "Pass the middle"],
    [0.62, "Slow near the top"],
    [0.76, "Reach the crest"],
    [0.95, "Hold the number"],
  ],
  cues: [
    { at: 0.09, sound: "sub", note: 33, length: 5.2, gain: 0.3, bend: 7 },
    { at: 0.75, sound: "glass", note: 74, gain: 0.24, room: 0.5 },
  ],
  draw(c, t, p) {
    const s = t * length,
      u = soft((s - 0.8) / 5.2),
      level = mix(838, 374, u),
      swell = 5 * Math.sin(Math.PI * Math.min(1, Math.max(0, (s - 0.8) / 6.2))) + 0.8
    const y = (x: number) => level + swell * Math.sin(x / 150 - s * 2.2) + swell * 0.4 * Math.sin(x / 61 + s * 1.7)
    ground(c, p.paper)
    c.fillStyle = p.ink
    c.beginPath()
    c.moveTo(0, 900)
    for (let x = 0; x <= 1600; x += 8) c.lineTo(x, y(x))
    c.lineTo(1600, 900)
    c.fill()
    const amount = p.title.match(/^([^\d]*)(\d[\d,]*\.?\d*)(.*)$/)
    let text = p.title
    if (amount) {
      const top = Number(amount[2].replaceAll(",", "")),
        places = amount[2].split(".")[1]?.length ?? 0
      text = amount[1] + mix(top * 0.12, top, u).toLocaleString("en-US", { minimumFractionDigits: places, maximumFractionDigits: places }) + amount[3]
    }
    const end = p.subtitle.match(/^(\d\d?):(\d\d)$/),
      note = end ? clock(mix(+end[1] * 60 + +end[2] - 363, +end[1] * 60 + +end[2], u)) : p.subtitle
    disc(c, 1040, y(1040) - 1, 8, p.accent)
    const w = set(c, text, 1064, y(1040) - 18, 40, p.ink, { weight: 600, track: -1.1 })
    set(c, note, 1080 + w, y(1040) - 18, 27, p.ink + "a0", { weight: 430, track: -0.4 })
  },
}
export default motion
