import { pair } from "../shared/pair.ts"
import { clamp, mix, type Motion } from "../shared/frame.ts"
import { baked, fbm, hash, soft } from "../shared/studio.ts"

const length = 2.4
const shots = pair(new URL("../assets/photos/rooftops.webp", import.meta.url), new URL("../assets/photos/groyne.webp", import.meta.url))
const tear = baked(() => Array.from({ length: 201 }, (_, i) => [900 * (i / 200), 780 + 90 * (fbm(i / 26, 3) - 0.5) + 34 * (fbm(i / 6, 9) - 0.5) + 5 * (hash(i, 2) - 0.5)] as const))
const rim = baked(() => Array.from({ length: 201 }, (_, i) => 13 + 34 * fbm(i / 9, 21) + 9 * hash(i, 5)))
const motion: Motion = {
  id: "paper-tear",
  name: "Paper Tear",
  layer: "Transitions",
  description: "The picture rips from top to bottom. Both halves pull away with a white fibrous edge and the next shot is underneath.",
  tags: ["transition", "tear", "paper", "rip", "collage", "tactile", "handmade", "poster", "rough", "reveal"],
  duration: length,
  poster: 0.44,
  media: ["From", "To"],
  prepare: shots.prepare,
  fields: [],
  defaults: shots.defaults,
  samples: [
    [0.05, "Hold the first shot"],
    [0.2, "Start the tear"],
    [0.32, "Run it down the page"],
    [0.46, "Pull the halves apart"],
    [0.64, "Drop them away"],
    [0.95, "Hold the next shot"],
  ],
  cues: [
    { at: 0.13, sound: "tear", gain: 0.7, length: 0.7 },
    { at: 0.45, sound: "paper", gain: 0.3 },
  ],
  draw(c, t, p) {
    const s = t * length,
      run = clamp((s - 0.3) / 0.5),
      pull = soft((s - 0.62) / 1.15) ** 1.3,
      line = tear(),
      white = rim()
    if (s < 0.3) return shots.from(c, p)
    shots.to(c, p, mix(1.05, 1, soft((s - 0.5) / 1.5)))
    if (pull >= 1) return
    for (const side of [1, -1]) {
      const open = (y: number) => clamp((run * 1.35 - y / 900) * 2.4) * 16
      c.save()
      c.translate(side * pull * 1020, pull * pull * 60)
      c.translate(800, 1200)
      c.rotate(side * pull * 0.2)
      c.translate(-800, -1200)
      const shape = (extra: number) => {
        c.beginPath()
        c.moveTo(side < 0 ? -60 : 1660, 0)
        c.lineTo(line[0][1] + side * open(0) - extra * side, 0)
        for (const [i, [y, x]] of line.entries()) c.lineTo(x + side * open(y) - side * extra * white[i] * clamp((run * 1.35 - y / 900) * 6), y)
        c.lineTo(line[200][1] + side * open(900), 960)
        c.lineTo(side < 0 ? -60 : 1660, 960)
        c.closePath()
      }
      c.shadowColor = "#000a"
      c.shadowBlur = 30 * run
      c.fillStyle = "#f6f3ec"
      shape(side < 0 ? 1 : 0.35)
      c.fill()
      c.shadowColor = "transparent"
      shape(0)
      c.clip()
      shots.from(c, p)
      c.restore()
    }
  },
}
export default motion
