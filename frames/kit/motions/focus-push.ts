import { artwork } from "../shared/artwork.ts"
import { mix, type Motion } from "../shared/frame.ts"
import { screenBounds } from "../shared/focus.ts"
import { alpha, dimensions, ground, props, set, shade, soft, step } from "../shared/studio.ts"

const length = 6
const photos = artwork({ rooftops: new URL("../assets/photos/rooftops.webp", import.meta.url) })
const motion: Motion = {
  id: "focus-push",
  name: "Focus Push",
  layer: "Motions",
  description: "One long zoom, as if somebody across the street had raised a pair of binoculars. The lens hunts, finds the spot and holds it.",
  tags: ["software", "photographs", "screenshot", "screen moves", "zoom", "camera", "telephoto", "photo", "cinema", "product demo", "full bleed"],
  duration: length,
  poster: 0.7,
  timing: { fps: 60, marks: { push: 0.9, focus: 3, settle: 3.7 } },
  media: ["Screen"],
  fields: ["title", "subtitle", "paper", "ink"],
  prepare: photos.prepare,
  defaults: { ...props("The attic across the square.", "Somebody is still up.", "#07080f", "#fff8e6", "#fff8e6"), target: "0.415,0.6,0.1,0.13" },
  samples: [
    [0.03, "Hold the wide shot"],
    [0.24, "Start the push"],
    [0.42, "Lose focus"],
    [0.56, "Find focus"],
    [0.7, "Read the spot"],
    [0.95, "Hold the close shot"],
  ],
  cues: [
    { at: 0.15, sound: "motor", gain: 0.12, length: 2.1 },
    { at: 0.5, sound: "gear", gain: 0.2 },
    { at: 0.61, sound: "latch", gain: 0.24 },
  ],
  draw(c, t, p) {
    const s = t * length,
      image = p.images?.[0] ?? photos.images.rooftops
    ground(c, p.paper)
    if (!image) return
    const [iw, ih] = dimensions(image),
      fit = p.images?.[0] ? Math.min(1600 / iw, 900 / ih) : Math.max(1600 / iw, 900 / ih),
      [w, h] = [iw * fit, ih * fit],
      [u, v, a, b] = screenBounds(p.target ?? motion.defaults.target!),
      go = soft((s - 0.9) / 2.1) ** 1.25,
      close = Math.max(1, Math.min(980 / (a * w), 620 / (b * h), 5)),
      zoom = Math.exp(Math.log(close) * go) * (1 + 0.012 * Math.max(0, s - 3)),
      hunt = step(s, 1.7, 2.5) - step(s, 2.75, 3.15) + 0.34 * (step(s, 3.12, 3.28) - step(s, 3.36, 3.6)),
      [x, y] = [800 + ((u + a / 2) * w - w / 2) * go, 450 + ((v + b / 2) * h - h / 2) * go]
    c.save()
    if (hunt > 0.01) {
      c.filter = "blur(" + hunt * 13 * (c.canvas.width / 1600) + "px)"
      c.translate(800, 450)
      c.scale(1 + hunt * 0.045, 1 + hunt * 0.045)
      c.translate(-800, -450)
    }
    c.translate(800, 450)
    c.scale(zoom, zoom)
    c.translate(-x, -y)
    c.drawImage(image, 800 - w / 2, 450 - h / 2, w, h)
    c.restore()
    const edge = c.createRadialGradient(800, 450, mix(900, 420, go), 800, 450, mix(1300, 980, go))
    edge.addColorStop(0, p.paper + "00")
    edge.addColorStop(1, p.paper + "d8")
    ground(c, edge)
    const line = (text: string, from: number, to: number) =>
      alpha(c, step(s, from, from + 0.12) - step(s, to, to + 0.12), () =>
        shade(c, "#000000", 7, 1, () => set(c, text, 800, 828, 35, p.ink, { font: "book", italic: true, align: "center" })),
      )
    line(p.title, 0.3, 2.4)
    line(p.subtitle, 3.7, 5.8)
  },
}
export default motion
