import { pair } from "../shared/pair.ts"
import { clamp, type Motion } from "../shared/frame.ts"
import { ground, soft } from "../shared/studio.ts"

const length = 2.8
const shots = pair(new URL("../assets/photos/lamp.webp", import.meta.url), new URL("../assets/photos/cabins.webp", import.meta.url))
const count = 20
const motion: Motion = {
  id: "slat-turn",
  name: "Slat Turn",
  layer: "Transitions",
  description: "A roadside billboard made of twenty prisms. They turn a third of the way round and stop on the next poster.",
  tags: ["transition", "billboard", "prism", "slats", "mechanical", "advertising", "street", "1980s", "vertical", "3D"],
  duration: length,
  poster: 0.48,
  media: ["From", "To"],
  prepare: shots.prepare,
  fields: ["paper"],
  defaults: { ...shots.defaults, paper: "#15171a" },
  samples: [
    [0.05, "Hold the first poster"],
    [0.24, "Release the slats"],
    [0.38, "Turn from the left"],
    [0.52, "Catch the edges"],
    [0.76, "Stop the last prism"],
    [0.96, "Hold the next poster"],
  ],
  cues: [
    { at: 0.12, sound: "motor", length: 1.8, gain: 0.24, pitch: -4 },
    { at: 0.82, sound: "latch", gain: 0.5 },
  ],
  draw(c, t, p) {
    const s = t * length,
      w = 1600 / count,
      [a, b] = shots.frames(p),
      radius = w / (2 * Math.sin(Math.PI / 3)),
      inner = radius * Math.cos(Math.PI / 3)
    ground(c, p.paper)
    for (let i = 0; i < count; i++) {
      const turn = (soft((s - 0.3 - i * 0.045) / 1.05) * Math.PI * 2) / 3,
        x = (i + 0.5) * w
      for (const [image, from] of [[a, 0], [b, -Math.PI * 2 / 3]] as const) {
        const angle = from + turn,
          facing = Math.cos(angle)
        if (facing <= 0.002) continue
        const center = Math.sin(angle) * inner,
          half = (w / 2) * facing,
          left = Math.max(-w / 2, center - half),
          right = Math.min(w / 2, center + half)
        if (right <= left) continue
        c.drawImage(image, i * w, 0, w, 900, x + center - half, 0, half * 2 + (turn === 0 || facing > 0.9999 ? 0.6 : 0), 900)
        const shadow = clamp((1 - facing) * 0.9)
        if (shadow > 0.004) {
          c.fillStyle = `rgb(6 8 10 / ${shadow})`
          c.fillRect(x + center - half, 0, half * 2, 900)
        }
      }
    }
  },
}
export default motion
