import { artwork } from "../shared/artwork.ts"
import { clamp, cover, mix, piece } from "../shared/frame.ts"
import { ground, measure, props, set } from "../shared/studio.ts"

const length = 8
const photos = artwork({
  dive: new URL("../assets/photos/dive.webp", import.meta.url),
  poppies: new URL("../assets/photos/poppies.webp", import.meta.url),
  coat: new URL("../assets/photos/coat.webp", import.meta.url),
})
const type = { font: "swiss", weight: 500 } as const
const motion = piece({
  id: "picture-headline",
  name: "Picture Headline",
  layer: "Motions",
  description: "A full-width sentence that opens up to let your pictures in. Put a slash where each picture belongs.",
  tags: ["photographs", "modern", "2024", "agency", "headline", "inline image", "photo", "loud", "big type", "website", "brand", "statement"],
  duration: length,
  poster: 0.8,
  timing: { fps: 60, marks: { first: 1, second: 1.9, third: 2.8 } },
  media: ["First picture", "Second picture", "Third picture"],
  fields: ["title", "paper", "ink"],
  prepare: photos.prepare,
  defaults: props("We make / slow films | for people / who would | rather be / outside", "", "#f2f1ed", "#141414", "#141414"),
  samples: [
    [0.02, "Say the sentence"],
    [0.18, "Open the first gap"],
    [0.3, "Open the second"],
    [0.42, "Open the third"],
    [0.8, "Read it whole"],
    [0.98, "Hold the pictures"],
  ],
  cues: [1, 1.9, 2.8].map((s, i) => ({ at: s / length, sound: "marimba" as const, note: [60, 64, 67][i], gain: 0.3, room: 0.3 })),
  draw(c, t, p) {
    const s = t * length,
      own = [photos.images.dive, photos.images.poppies, photos.images.coat],
      lines = p.title.split("|").map((line) => line.trim().split("/").map((part) => part.trim())),
      gap = 26,
      span = p.span ?? 1600
    let size = 216
    const picture = (k: number) => size * k
    const total = (line: string[]) => line.reduce((n, part) => n + measure(c, part, size, { ...type, track: -size * 0.045 }), 0) + (line.length - 1) * (picture(1.5) + gap * 2)
    size *= Math.min(1, (span - 100) / Math.max(...lines.map(total)))
    const track = -size * 0.045,
      lead = size * 1.06,
      top = 450 - (lines.length * lead) / 2 + size * 0.83
    ground(c, p.paper)
    let n = 0
    for (const [row, line] of lines.entries()) {
      let x = 850 - span / 2
      const y = top + row * lead
      for (const [i, part] of line.entries()) {
        if (i) {
          const u = clamp((s - 1 - n * 0.9) / 0.95),
            e = u < 1 ? 1 - Math.exp(-7 * u) * Math.cos(u * 5) : 1,
            w = Math.max(0, picture(1.5) * e),
            space = mix(size * 0.2, gap * 2, clamp(e)),
            image = p.images?.[n] ?? own[n % 3]
          x += space / 2
          if (w > 1 && image) {
            c.save()
            c.beginPath()
            c.roundRect(x, y - size * 0.735, w, size * 0.76, size * 0.1)
            c.clip()
            const full = picture(1.5) * 1.06,
              zoom = mix(1.3, 1, clamp((s - 1 - n * 0.9) / 5))
            cover(c, image, x + w / 2 - (full * zoom) / 2, y - size * 0.355 - (size * 0.8 * zoom) / 2, full * zoom, size * 0.8 * zoom)
            c.restore()
          }
          x += w + space / 2
          n++
        }
        x += set(c, part, x, y, size, p.ink, { ...type, track })
      }
    }
  },
})
export default motion
