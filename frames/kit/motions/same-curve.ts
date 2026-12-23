import { artwork } from "../shared/artwork.ts"
import { cover, type Motion } from "../shared/frame.ts"
import { fitted, ground, props, set, step } from "../shared/studio.ts"

const length = 8
const marks = { orange: 0.95, bowl: 1.8, moss: 2.5, glass: 3, buoy: 3.45, rain: 4.1, wool: 4.95, title: 6 }
const cuts = [0, ...Object.values(marks)]
const plates = {
  Loaf: new URL("../assets/same-curve/loaf.webp", import.meta.url),
  Orange: new URL("../assets/same-curve/orange.webp", import.meta.url),
  Bowl: new URL("../assets/same-curve/bowl.webp", import.meta.url),
  Moss: new URL("../assets/same-curve/moss.webp", import.meta.url),
  Glass: new URL("../assets/same-curve/float.webp", import.meta.url),
  Buoy: new URL("../assets/same-curve/buoy.webp", import.meta.url),
  Umbrella: new URL("../assets/same-curve/rain.webp", import.meta.url),
  Wool: new URL("../assets/same-curve/wool.webp", import.meta.url),
}
const photos = artwork(plates)
const media = Object.keys(plates)
const motion: Motion = {
  id: "same-curve",
  name: "Same Curve",
  layer: "Motions",
  description: "Eight close-ups cut from crust to citrus to enamel and around the color wheel, each following the same curve. The loaf returns with a title above it.",
  tags: ["photographs", "match cut", "macro", "still life", "texture", "color", "arc", "montage", "full bleed", "title"],
  duration: length,
  poster: 0.92,
  timing: { fps: 60, marks },
  media,
  prepare: photos.prepare,
  fields: ["title", "ink"],
  defaults: props("In the Round", "", "#a6b4a9", "#231813", "#b75c27"),
  samples: [
    [0.06, "Start on the crust"],
    [0.17, "Cut to orange peel"],
    [0.27, "Follow the enamel rim"],
    [0.4, "Catch the light in glass"],
    [0.68, "Hold on wool"],
    [0.92, "Name the curve"],
  ],
  cues: [
    { at: marks.bowl / length, sound: "pluck", note: 55, gain: 0.14, length: 0.38 },
    { at: marks.glass / length, sound: "glass", pitch: -5, gain: 0.1 },
    { at: marks.rain / length, sound: "drop", pitch: -3, gain: 0.12 },
    { at: marks.title / length, sound: "pluck", note: 48, gain: 0.17, length: 1.2, room: 0.35 },
  ],
  draw(c, t, p) {
    const s = t * length
    let shot = 0
    while (shot + 1 < cuts.length && s + 1e-9 >= cuts[shot + 1]) shot++
    const slot = shot % media.length,
      image = p.images?.[slot] ?? photos.images[media[slot]],
      u = step(s, cuts[shot], cuts[shot + 1] ?? length),
      zoom = 1 + (shot === media.length ? 0.024 : 0.012) * (shot % 2 ? 1 - u : u)
    if (image) {
      c.save()
      c.translate(800, 414)
      c.scale(zoom, zoom ** 2)
      cover(c, image, -800, -414)
      c.restore()
    } else ground(c, p.paper)
    if (shot === media.length) {
      const type = { font: "book", align: "center" } as const,
        size = fitted(c, p.title, 60, 1360, type)
      set(c, p.title, 800, 207 + size * 0.31, size, p.ink, type)
    }
  },
}
export default motion
