import { pair } from "../shared/pair.ts"
import { clamp, type Motion } from "../shared/frame.ts"
import { disc } from "../shared/studio.ts"

const length = 2.4
const shots = pair(new URL("../assets/photos/poppies.webp", import.meta.url), new URL("../assets/photos/dive.webp", import.meta.url))
const rings = ["#f7b733", "#fc4a1a", "#e9e4d4", "#1c5d75"]
const motion: Motion = {
  id: "iris-rings",
  name: "Iris Rings",
  layer: "Transitions",
  description: "Four flat colours open like a target, and the next shot arrives in the last ring.",
  tags: ["transition", "iris", "circle", "colour", "1970s", "geometric", "wipe", "bright", "playful", "bold"],
  duration: length,
  poster: 0.5,
  media: ["From", "To"],
  prepare: shots.prepare,
  fields: [],
  defaults: shots.defaults,
  samples: [
    [0.05, "Hold the first shot"],
    [0.28, "Open the first ring"],
    [0.4, "Chase it with three more"],
    [0.52, "Let the next shot in"],
    [0.68, "Fill the frame"],
    [0.95, "Hold the next shot"],
  ],
  cues: rings.map((_, i) => ({ at: (0.45 + i * 0.12) / length, sound: "pluck" as const, note: 55 + i * 5, gain: 0.24 })),
  draw(c, t, p) {
    const s = t * length,
      grow = (i: number) => clamp((s - 0.45 - i * 0.12) / 0.95) ** 2.2 * 990
    shots.from(c, p)
    for (const [i, color] of rings.entries()) if (grow(i) > 0) disc(c, 800, 450, grow(i), color)
    const r = grow(4)
    if (!r) return
    c.beginPath()
    c.arc(800, 450, r, 0, Math.PI * 2)
    c.clip()
    shots.to(c, p, 1 + 0.08 * (1 - clamp((s - 0.9) / 1.2)))
  },
}
export default motion
