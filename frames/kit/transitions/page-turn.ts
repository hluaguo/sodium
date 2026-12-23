import { pair } from "../shared/pair.ts"
import { mix, type Motion } from "../shared/frame.ts"
import { soft } from "../shared/studio.ts"

const length = 2.6
const shots = pair(new URL("../assets/photos/stairs.webp", import.meta.url), new URL("../assets/photos/coat.webp", import.meta.url))
const motion: Motion = {
  id: "page-turn",
  name: "Page Turn",
  layer: "Transitions",
  description: "The shot is the page of a heavy book. It bends, shows its pale back and falls to the left.",
  tags: ["photographs", "transition", "page", "book", "paper", "editorial", "curl", "story", "print", "realistic", "soft"],
  duration: length,
  poster: 0.46,
  media: ["From", "To"],
  prepare: shots.prepare,
  fields: [],
  defaults: shots.defaults,
  samples: [
    [0.05, "Rest on the page"],
    [0.25, "Lift the corner"],
    [0.4, "Bend the sheet"],
    [0.55, "Show the back"],
    [0.75, "Lay it down"],
    [0.96, "Read the next page"],
  ],
  cues: [{ at: 0.12, sound: "paper", gain: 0.5, length: 1.4, pan: 0.5, endPan: -0.5 }],
  draw(c, t, p) {
    const u = soft((t - 0.1) / 0.82),
      fold = mix(1700, -420, u),
      angle = 0.17 * Math.sin(Math.PI * u) + 0.02,
      width = mix(120, 460, Math.sin(Math.PI * Math.min(1, u * 1.05)))
    shots.to(c, p)
    if (u >= 1) return
    const edge = (x: number, side: number) => {
      c.beginPath()
      c.moveTo(x + Math.tan(angle) * 1000, -100)
      c.lineTo(x - Math.tan(angle) * 1000, 1900)
      c.lineTo(side < 0 ? -4000 : 5000, 1900)
      c.lineTo(side < 0 ? -4000 : 5000, -100)
      c.closePath()
    }
    c.save()
    c.transform(1, 0, 0, 1, 0, 0)
    const cast = c.createLinearGradient(fold, 0, fold + width * 0.9, 0)
    cast.addColorStop(0, "#0009")
    cast.addColorStop(0.3, "#0004")
    cast.addColorStop(1, "#0000")
    edge(fold, 1)
    c.fillStyle = cast
    c.fill()
    c.restore()
    c.save()
    edge(fold, -1)
    c.clip()
    shots.from(c, p)
    const near = c.createLinearGradient(fold - width * 1.25, 0, fold, 0)
    near.addColorStop(0, "#0000")
    near.addColorStop(0.72, "#0005")
    near.addColorStop(1, "#0007")
    c.fillStyle = near
    c.fillRect(0, 0, 1600, 900)
    c.restore()
    c.save()
    edge(fold, -1)
    c.clip()
    c.beginPath()
    const slant = Math.tan(angle)
    c.moveTo(fold + slant * 1000, -100)
    c.lineTo(fold - width + slant * 1000 + 40 * angle * 10, -100)
    c.quadraticCurveTo(fold - width * 1.1 + slant * 400, 450, fold - width * 0.86 - slant * 900, 1900)
    c.lineTo(fold - slant * 1000, 1900)
    c.closePath()
    const back = c.createLinearGradient(fold - width, 0, fold, 0)
    for (const [at, tone] of [[0, "#e6dfd0"], [0.24, "#fbf8f0"], [0.55, "#efe8da"], [0.84, "#cfc6b4"], [1, "#a89e8b"]] as const) back.addColorStop(at, tone)
    c.shadowColor = "#0008"
    c.shadowBlur = 34
    c.fillStyle = back
    c.fill()
    c.restore()
  },
}
export default motion
