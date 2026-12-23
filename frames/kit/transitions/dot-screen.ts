import { pair } from "../shared/pair.ts"
import { clamp, type Motion } from "../shared/frame.ts"

const length = 2.2
const shots = pair(new URL("../assets/photos/neon.webp", import.meta.url), new URL("../assets/photos/oil.webp", import.meta.url))
const cell = 40
const motion: Motion = {
  id: "dot-screen",
  name: "Dot Screen",
  layer: "Transitions",
  description: "A printer's dot screen swells from the left. The next shot shows through the dots until they join.",
  tags: ["transition", "halftone", "dots", "print", "pop art", "newspaper", "wipe", "graphic", "1960s", "pattern"],
  duration: length,
  poster: 0.48,
  media: ["From", "To"],
  prepare: shots.prepare,
  fields: [],
  defaults: shots.defaults,
  samples: [
    [0.05, "Hold the first shot"],
    [0.22, "Prick the first dots"],
    [0.36, "Swell across the frame"],
    [0.5, "Join on the left"],
    [0.72, "Close the last gaps"],
    [0.96, "Hold the next shot"],
  ],
  cues: [{ at: 0.1, sound: "fizz", length: 1.6, gain: 0.3, pan: -0.7, endPan: 0.7 }],
  draw(c, t, p) {
    const s = t * length
    shots.from(c, p)
    c.beginPath()
    for (let j = -1; j < 34; j++)
      for (let i = -1; i < 42; i++) {
        const x = i * cell + (j % 2 ? cell / 2 : 0),
          y = j * cell * 0.72,
          u = clamp((s - 0.25 - (x / 1600) * 0.85) / 0.75),
          r = cell * 0.66 * u * u * (3 - 2 * u)
        if (r < 0.4) continue
        c.moveTo(x + r, y)
        c.arc(x, y, r, 0, Math.PI * 2)
      }
    c.clip()
    shots.to(c, p)
  },
}
export default motion
