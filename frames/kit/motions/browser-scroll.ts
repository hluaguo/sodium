import { artwork } from "../shared/artwork.ts"
import { clamp, cover, mix, piece } from "../shared/frame.ts"
import { alpha, clipped, dimensions, disc, fitted, ground, pill, props, rule, set, shade, soft, step, wrapped, type Pen } from "../shared/studio.ts"

const length = 8
const photos = artwork({ stairs: new URL("../assets/photos/stairs.webp", import.meta.url), coat: new URL("../assets/photos/coat.webp", import.meta.url), lamp: new URL("../assets/photos/lamp.webp", import.meta.url) })
const W = 1180
function page(c: Pen) {
  const { stairs, coat, lamp } = photos.images,
    type = { font: "book", weight: 500 } as const,
    ink = "#29241d"
  c.fillStyle = "#fbf7ee"
  c.fillRect(0, 0, W, 1720)
  set(c, "Casa Tufo", 40, 52, 27, ink, type)
  for (const [i, name] of ["Rooms", "Table", "Getting here"].entries()) set(c, name, W - 330 + i * 110, 52, 19, ink, type)
  if (stairs) clipped(c, 0, 84, W, 560, 0, () => cover(c, stairs, 0, 84, W, 560))
  set(c, "Six rooms above the olive terraces", 40, 610, 58, "#fffaf0", { ...type, track: -1.2 })
  set(c, "Built in 1911, closed for forty years, and open again since March.", 40, 736, 28, ink, type)
  set(c, "Breakfast is whatever the garden did overnight.", 40, 774, 28, ink, type)
  for (const [i, [image, name, price]] of ([[coat, "The blue room", "140"], [lamp, "The reading room", "165"]] as const).entries()) {
    const x = 40 + i * 560
    if (image) clipped(c, x, 850, 540, 600, 0, () => cover(c, image, x, 850, 540, 600, 0.8, 0.5))
    set(c, name, x, 1492, 27, ink, type)
    set(c, "from € " + price, x + 540, 1492, 24, ink, { ...type, italic: true, align: "right" })
  }
  rule(c, 40, 1580, W - 40, 1580, ink + "40", 1)
  set(c, "Write to us", 40, 1640, 40, ink, type)
}
const motion = piece({
  id: "browser-scroll",
  name: "Browser Scroll",
  layer: "Motions",
  description: "A full-page screenshot scrolls inside a clean browser window, pausing where people read.",
  tags: ["software", "website", "browser", "screenshot", "scroll", "mockup", "product demo", "web design", "portfolio", "modern", "launch"],
  duration: length,
  poster: 0.2,
  timing: { fps: 60, marks: { first: 1.2, second: 4.2 } },
  media: ["Full-page screenshot"],
  prepare: photos.prepare,
  fields: ["title", "subtitle", "paper", "ink"],
  defaults: props("casatufo.example", "", "#a8b89a", "#29241d", "#29241d"),
  samples: [
    [0.03, "Open the page"],
    [0.24, "Start to scroll"],
    [0.42, "Pause to read"],
    [0.6, "Scroll again"],
    [0.75, "Reach the end"],
    [0.97, "Hold the footer"],
  ],
  cues: [
    { at: 0.16, sound: "roll", gain: 0.12, length: 1.1 },
    { at: 0.53, sound: "roll", gain: 0.12, length: 1.1 },
  ],
  draw(c, t, p) {
    const s = t * length,
      x = 800 - W / 2,
      bar = 46,
      image = p.images?.[0],
      long = image ? (W * dimensions(image)[1]) / Math.max(1, dimensions(image)[0]) : 1720,
      span = p.span ?? 1600,
      narrow = span < 1200,
      k = narrow ? (span * 0.92) / W : 1,
      caption = { font: "quiet", weight: 600, track: -1 } as const,
      size = narrow ? 40 : 34,
      lines = p.subtitle ? wrapped(c, p.subtitle, size, narrow ? span - 64 : 1180, caption) : [],
      head = lines.length * size * 1.15,
      H = Math.min(long, narrow ? (900 - 160 - head) / k - bar : p.subtitle ? 600 : 686),
      y = 450 - (H + bar) / 2 + (narrow ? head / 2 / k : p.subtitle ? -50 : 2),
      far = Math.max(0, long - H),
      down = far * (0.6 * soft((s - 1.2) / 1.7) + 0.4 * soft((s - 4.2) / 1.7)),
      rise = 30 * (1 - soft(clamp(s / 0.6)))
    ground(c, p.paper)
    alpha(c, step(s, 0.5, 1), () => {
      const top = narrow ? 450 + (y - 450) * k - head + 10 : 806 - (lines.length - 1) * 12
      for (const [i, line] of lines.entries())
        set(c, line, 800, top + i * size * 1.15, fitted(c, line, size, narrow ? span - 64 : 1400, caption), p.ink, { ...caption, align: "center" })
    })
    c.translate(800, 450 + rise)
    c.scale(k, k)
    c.translate(-800, -450)
    shade(c, "#1f2a1870", 54, 26, () => pill(c, x, y, W, H + bar, 13, "#fff"))
    clipped(c, x, y, W, H + bar, 13, () => {
      c.fillStyle = "#efece6"
      c.fillRect(x, y, W, bar)
      for (const [i, color] of ["#e06c5f", "#e3b341", "#6dae58"].entries()) disc(c, x + 25 + i * 21, y + bar / 2, 6.5, color)
      pill(c, 620, y + 9, 360, 28, 8, "#fff")
      set(c, p.title, 800, y + 29, fitted(c, p.title, 16, 330, { font: "quiet", weight: 500 }), "#4b4740", { font: "quiet", weight: 500, align: "center" })
      c.beginPath()
      c.rect(x, y + bar, W, H)
      c.clip()
      c.translate(x, y + bar - down)
      if (image) c.drawImage(image, 0, 0, W, long)
      else page(c)
    })
    if (far) {
      const thumb = (H * H) / long
      pill(c, x + W - 11, y + bar + 4 + mix(0, H - thumb - 8, down / far), 6, thumb, 3, "#0004")
    }
  },
})
export default motion
