import { artwork } from "../shared/artwork.ts"
import { clamp, cover, mix, type Motion } from "../shared/frame.ts"
import { alpha, baked, disc, ground, props, set, shade, sheet, soft } from "../shared/studio.ts"

const length = 6
const photos = artwork({ cabins: new URL("../assets/photos/cabins.webp", import.meta.url) })
const faded = baked((_: string) => {
  const [canvas, c] = sheet()
  c.filter = "grayscale(.82) contrast(.72) brightness(1.12) sepia(.2)"
  if (photos.images.cabins) cover(c, photos.images.cabins)
  return canvas
})
const motion: Motion = {
  id: "before-after",
  name: "Before and After",
  layer: "Motions",
  description: "One picture edge to edge, with a line you drag across it. Supply the picture before and after your edit.",
  tags: ["software", "photographs", "ui", "photo", "compare", "slider", "edit", "colour", "full bleed", "restoration", "product demo", "camera"],
  duration: length,
  poster: 0.62,
  timing: { fps: 60, marks: { drag: 0.8, back: 2.8, settle: 4.6 } },
  media: ["Before", "After"],
  prepare: photos.prepare,
  fields: ["title", "subtitle"],
  defaults: props("As found", "Restored", "#1a1a1a", "#ffffff", "#ffffff"),
  samples: [
    [0.03, "Start with the original"],
    [0.22, "Pull the line across"],
    [0.42, "Show the whole edit"],
    [0.56, "Go back to check"],
    [0.78, "Rest in the middle"],
    [0.97, "Compare the halves"],
  ],
  cues: [
    { at: 0.13, sound: "brush", length: 1.7, gain: 0.2, pan: 0.5, endPan: -0.4 },
    { at: 0.47, sound: "brush", length: 1.5, gain: 0.16, pan: -0.4, endPan: 0.2 },
  ],
  draw(c, t, p) {
    const s = t * length,
      x = mix(mix(mix(1480, 170, soft((s - 0.8) / 1.8)), 1130, soft((s - 2.8) / 1.5)), 800, soft((s - 4.5) / 0.9)),
      after = p.images?.[1] ?? photos.images.cabins,
      before = p.images?.[0] ?? (after && faded("own"))
    ground(c, p.paper)
    if (before) cover(c, before)
    c.save()
    c.beginPath()
    c.rect(x, 0, 1600 - x, 900)
    c.clip()
    if (after) cover(c, after)
    c.restore()
    shade(c, "#0006", 12, 0, () => {
      c.fillStyle = "#fff"
      c.fillRect(x - 1.5, 0, 3, 900)
      disc(c, x, 640, 25, "#fff")
    })
    c.strokeStyle = "#222"
    c.lineWidth = 2.4
    c.lineCap = c.lineJoin = "round"
    c.stroke(new Path2D(`M${x - 6} 633l-7 7 7 7M${x + 6} 633l7 7-7 7`))
    const type = { font: "quiet", weight: 600 } as const
    alpha(c, clamp((x - 190) / 120), () => shade(c, "#0009", 9, 1, () => set(c, p.title, 48, 850, 25, p.ink, type)))
    alpha(c, clamp((1390 - x) / 120), () => shade(c, "#0009", 9, 1, () => set(c, p.subtitle, 1552, 850, 25, p.ink, { ...type, align: "right" })))
  },
}
export default motion
