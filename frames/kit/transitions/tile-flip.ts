import { pair } from "../shared/pair.ts"
import { clamp, type Motion } from "../shared/frame.ts"
import { ground, soft } from "../shared/studio.ts"

const length = 2.6
const shots = pair(new URL("../assets/photos/cabins.webp", import.meta.url), new URL("../assets/photos/alps.webp", import.meta.url))
const [cols, rows] = [16, 9]
const motion: Motion = {
  id: "tile-flip",
  name: "Tile Flip",
  layer: "Transitions",
  description: "One hundred and forty-four square tiles turn over in a diagonal wave, like a stadium card stunt.",
  tags: ["transition", "tiles", "grid", "flip", "mosaic", "wave", "stadium", "geometric", "mechanical", "precise"],
  duration: length,
  poster: 0.5,
  media: ["From", "To"],
  prepare: shots.prepare,
  fields: ["paper"],
  defaults: { ...shots.defaults, paper: "#11161a" },
  samples: [
    [0.04, "Hold the first shot"],
    [0.24, "Turn the corner tiles"],
    [0.4, "Send the wave across"],
    [0.55, "Mix both pictures"],
    [0.74, "Finish the far corner"],
    [0.96, "Hold the next shot"],
  ],
  cues: Array.from({ length: 16 }, (_, i) => ({ at: 0.12 + i * 0.045, sound: "tick" as const, gain: 0.26, pitch: i % 3, pan: i / 8 - 1 })),
  draw(c, t, p) {
    const s = t * length,
      size = 100,
      [a, b] = shots.frames(p)
    ground(c, p.paper)
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const u = soft((s - 0.25 - (i + j) * 0.062) / 0.55),
          k = Math.cos(u * Math.PI),
          w = Math.max(0.5, Math.abs(k) * size),
          x = i * size + size / 2,
          y = j * size
        c.drawImage(k > 0 ? a : b, x - size / 2, y, size, size, x - w / 2, y, w + (u === 0 || u === 1 ? 0.6 : 0), size + (u === 0 || u === 1 ? 0.6 : 0))
        const dark = clamp((1 - Math.abs(k)) * 0.62)
        if (dark) {
          c.fillStyle = `rgb(8 12 16 / ${dark})`
          c.fillRect(x - w / 2, y, w, size)
        }
      }
  },
}
export default motion
