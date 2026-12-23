import { artwork } from "../shared/artwork.ts"
import { cover, mix, type Motion } from "../shared/frame.ts"
import { alpha, ground, props, set, shade, step } from "../shared/studio.ts"

const length = 9
const photos = artwork({ rooftops: new URL("../assets/photos/rooftops.webp", import.meta.url), neon: new URL("../assets/photos/neon.webp", import.meta.url), lamp: new URL("../assets/photos/lamp.webp", import.meta.url) })
const motion: Motion = {
  id: "photo-essay",
  name: "Photo Essay",
  layer: "Sequences",
  description: "Three photographs, edge to edge. Each drifts a little under one line of small serif type and cuts straight to the next.",
  tags: ["photographs", "photography", "editorial", "magazine", "documentary", "full bleed", "caption", "serif", "story", "travel", "slow", "film"],
  duration: length,
  poster: 0.17,
  timing: { fps: 60, marks: { second: 3, third: 6 } },
  media: ["First photo", "Second photo", "Third photo"],
  prepare: photos.prepare,
  fields: ["title", "ink"],
  defaults: props("Nine o'clock, and the street is still talking. / The bakery never turned its sign off. / Upstairs, someone reads to the end of the chapter.", "", "#0a0a0c", "#fff7e6", "#fff7e6"),
  samples: [
    [0.03, "Open on the city"],
    [0.17, "Read one line"],
    [0.36, "Cut to the street"],
    [0.5, "Stay a moment"],
    [0.7, "Go inside"],
    [0.95, "End quietly"],
  ],
  cues: [0, 1 / 3, 2 / 3].map((at, i) => ({ at, sound: "pad" as const, note: [45, 50, 43][i], length: 3.4, gain: 0.2, room: 0.7 })),
  draw(c, t, p) {
    const s = Math.min(t * length, length - 0.001),
      i = Math.floor(s / 3),
      u = (s % 3) / 3,
      image = p.images?.[i] ?? [photos.images.rooftops, photos.images.neon, photos.images.lamp][i],
      line = (p.title.split("/")[i] ?? "").trim()
    ground(c, p.paper)
    if (image) {
      const z = [mix(1.02, 1.09, u), 1.07, mix(1.1, 1.03, u)][i],
        x = i === 1 ? mix(-14, 14, u) : 0
      cover(c, image, 800 - 800 * z + x, 450 - 450 * z, 1600 * z, 900 * z)
    }
    const shadow = c.createLinearGradient(0, 640, 0, 900)
    shadow.addColorStop(0, p.paper + "00")
    shadow.addColorStop(1, p.paper + "d0")
    c.fillStyle = shadow
    c.fillRect(0, 640, 1600, 260)
    alpha(c, step(s % 3, 0.35, 0.95), () => shade(c, "#000000c0", 14, 1, () => set(c, line, 72, 832, 36, p.ink, { font: "serif", weight: 400, italic: true })))
  },
}
export default motion
