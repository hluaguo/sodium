import { artwork } from "../shared/artwork.ts"
import { TAU, clamp, cover, mix, type Motion } from "../shared/frame.ts"
import { baked, ground, hash, props, random, set, sheet, soft } from "../shared/studio.ts"

const length = 8
const photos = artwork({
  cabins: new URL("../assets/photos/cabins.webp", import.meta.url),
  coat: new URL("../assets/photos/coat.webp", import.meta.url),
  dive: new URL("../assets/photos/dive.webp", import.meta.url),
  alps: new URL("../assets/photos/alps.webp", import.meta.url),
  stairs: new URL("../assets/photos/stairs.webp", import.meta.url),
  rooftops: new URL("../assets/photos/rooftops.webp", import.meta.url),
})
const motion: Motion = {
  id: "contact-sheet",
  name: "Contact Sheet",
  layer: "Motions",
  description: "A darkroom sheet with a whole roll of film on it. A red grease pencil rings one frame and the camera goes in close.",
  tags: ["photographs", "photography", "film", "35mm", "contact sheet", "darkroom", "grease pencil", "black and white", "dense", "edit", "selection", "analog"],
  duration: length,
  poster: 0.7,
  timing: { fps: 60, marks: { develop: 0.2, circle: 3, push: 4.6 } },
  media: ["Picked photo", "Second photo", "Third photo", "Fourth photo", "Fifth photo", "Sixth photo"],
  prepare: photos.prepare,
  fields: ["title", "subtitle", "accent"],
  defaults: props("5063", "Roll 12", "#0c0b0a", "#e8d9a8", "#e2372b"),
  samples: [
    [0.03, "Expose the paper"],
    [0.18, "Bring up the roll"],
    [0.34, "Look along the strips"],
    [0.46, "Circle one frame"],
    [0.68, "Move in on it"],
    [0.96, "Keep the picture"],
  ],
  cues: [
    { at: 0.03, sound: "switch", gain: 0.3 },
    { at: 0.38, sound: "brush", length: 0.8, gain: 0.34, pitch: 3 },
    { at: 0.58, sound: "sweep", length: 1.4, gain: 0.12 },
  ],
  draw(c, t, p) {
    const s = t * length,
      w = 246,
      h = 164,
      [px, py] = [3, 2],
      cell = (i: number, j: number) => [22 + i * (w + 12), 24 + j * 218] as const,
      all = [photos.images.cabins, photos.images.coat, photos.images.dive, photos.images.alps, photos.images.stairs, photos.images.rooftops].map((image, i) => p.images?.[i] ?? image),
      print = roll(all.map((image) => (image ? identity(image) : 0)).join(), all, p.title, p.ink)
    ground(c, p.paper)
    const [fx, fy] = cell(px, py),
      push = soft((s - 4.6) / 2),
      z = mix(1, 3.4, push)
    c.translate(800, 450)
    c.scale(z, z)
    c.translate(-mix(800, fx + w / 2, push), -mix(450, fy + h / 2, push))
    c.globalAlpha = soft((s - 0.2) / 1.6)
    c.drawImage(print, 0, 0, 1600, 900)
    c.globalAlpha = 1
    const u = clamp((s - 3) / 1.1)
    if (!u) return
    c.strokeStyle = p.accent
    c.lineCap = "round"
    for (let i = 0; i < 120 * u; i++) {
      const at = (k: number) => {
        const a = -2.2 + (k / 120) * TAU * 1.16,
          r = 1 + 0.035 * Math.sin(k * 0.13) + k * 0.0006
        return [fx + w / 2 + Math.cos(a) * (w / 2 + 12) * r, fy + h / 2 + Math.sin(a) * (h / 2 + 13) * r] as const
      }
      c.lineWidth = 5 + 2.4 * hash(i, 3)
      c.globalAlpha = 0.8 + 0.2 * hash(i, 9)
      c.beginPath()
      c.moveTo(...at(i))
      c.lineTo(...at(i + 1))
      c.stroke()
    }
    c.globalAlpha = 1
  },
}
let serial = 0
const known = new WeakMap<object, number>()
function identity(image: object) {
  if (!known.has(image)) known.set(image, ++serial)
  return known.get(image)!
}
let source: readonly (CanvasImageSource | undefined)[] = []
const develop = baked((_: string, title: string, ink: string) => {
  const [canvas, c] = sheet(3200, 1800)
  c.scale(2, 2)
  const r = random(6),
    w = 246,
    h = 164
  for (let j = 0; j < 4; j++) {
    const y = 24 + j * 218
    c.fillStyle = "#171513"
    c.fillRect(0, y - 26, 1600, h + 52)
    c.fillStyle = "#e9e4da"
    for (let i = 0; i < 74; i++) for (const yy of [y - 20, y + h + 9]) c.fillRect(6 + i * 21.8, yy, 11, 9)
    for (let i = 0; i < 6; i++) {
      const n = j === 2 && i === 3 ? 0 : 1 + ((i + j * 2) % 5),
        image = source[n],
        x = 22 + i * (w + 12)
      if (image) {
        c.save()
        c.beginPath()
        c.rect(x, y, w, h)
        c.clip()
        c.filter = `grayscale(1) contrast(${1.08 + r() * 0.3}) brightness(${0.72 + r() * 0.62})`
        const zoom = n ? 1.05 + r() * 0.75 : 1.02
        cover(c, image, x - (w * (zoom - 1)) * r(), y - h * (zoom - 1) * r(), w * zoom, h * zoom)
        c.restore()
      }
      set(c, String(j * 6 + i + 1) + (r() > 0.6 ? "A" : ""), x + 18, y - 5, 12, ink, { font: "sans", weight: 600 })
      set(c, "FRAMES " + title, x + 92, y - 5, 11, ink, { font: "sans", weight: 600, track: 1 })
    }
  }
  return canvas
})
function roll(key: string, images: readonly (CanvasImageSource | undefined)[], title: string, ink: string) {
  source = images
  return develop(key, title, ink)
}
export default motion
