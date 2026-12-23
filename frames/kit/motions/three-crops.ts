import { artwork } from "../shared/artwork.ts"
import { clamp, cover, mix, type Motion } from "../shared/frame.ts"
import { alpha, clipped, ground, props, set, soft, step } from "../shared/studio.ts"

const length = 6
const photos = artwork({ poppies: new URL("../assets/photos/poppies.webp", import.meta.url) })
const shapes = [
  [[800, 420, 960, 540], [0.5, 0.5]],
  [[470, 420, 304, 540], [0, 1]],
  [[860, 420, 432, 540], [0.02, 1]],
  [[1240, 420, 270, 270], [1, 0]],
] as const
const motion: Motion = {
  id: "three-crops",
  name: "Three Crops",
  layer: "Motions",
  description: "One wide picture splits into the three sizes a campaign needs, each cropped to its own best part.",
  tags: ["photographs", "photo", "crop", "social", "aspect ratio", "campaign", "layout", "modern", "resize", "publishing", "product demo", "white"],
  duration: length,
  poster: 0.75,
  timing: { fps: 60, marks: { split: 1.1, label: 2.6 } },
  media: ["Photo"],
  prepare: photos.prepare,
  fields: ["title", "paper", "ink"],
  defaults: props("Story / Portrait / Square", "", "#ffffff", "#17191c", "#17191c"),
  samples: [
    [0.03, "Start with one picture"],
    [0.22, "Make two copies"],
    [0.32, "Crop each one"],
    [0.42, "Line them up"],
    [0.75, "Name the sizes"],
    [0.97, "Hold the set"],
  ],
  cues: [
    { at: 0.18, sound: "paper", gain: 0.3 },
    { at: 0.24, sound: "paper", gain: 0.24, pitch: 3 },
    { at: 0.3, sound: "paper", gain: 0.2, pitch: 5 },
  ],
  draw(c, t, p) {
    const s = t * length,
      image = p.images?.[0] ?? photos.images.poppies,
      names = p.title.split("/").map((name) => name.trim())
    ground(c, p.paper)
    if (!image) return
    const [from, [ax0, ay0]] = shapes[0]
    for (const i of [3, 2, 1]) {
      const [to, [ax, ay]] = shapes[i],
        u = 1 - (1 - clamp((s - 1.1 - (i - 1) * 0.14) / 1.3)) ** 4,
        [x, y, w, h] = from.map((v, k) => mix(v, to[k], u)),
        bottom = i === 3 ? mix(0, 135, u) : 0,
        zoom = mix(1, 1.05, soft((s - 2) / 4))
      clipped(c, x - w / 2, y - h / 2 + bottom, w, h, 3, () => cover(c, image, x - (w * zoom) / 2, y - (h * zoom) / 2 + bottom, w * zoom, h * zoom, mix(ax0, ax, u), mix(ay0, ay, u)))
      alpha(c, step(s, 2.5 + i * 0.12, 2.9 + i * 0.12), () => {
        const left = to[0] - to[2] / 2
        set(c, names[i - 1] ?? "", left, 730, 20, p.ink, { font: "quiet", weight: 600 })
        set(c, ["1080 x 1920", "1080 x 1350", "1080 x 1080"][i - 1], left, 758, 18, p.ink + "90", { font: "quiet" })
      })
    }
  },
}
export default motion
