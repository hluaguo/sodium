import { artwork } from "../shared/artwork.ts"
import { mix, type Motion } from "../shared/frame.ts"
import { screenBounds } from "../shared/focus.ts"
import { alpha, at, clipped, dimensions, ground, props, rule, set, shade, soft, step } from "../shared/studio.ts"

const length = 5
const photos = artwork({ alps: new URL("../assets/photos/alps.webp", import.meta.url) })
const motion: Motion = {
  id: "detail-lift",
  name: "Detail Lift",
  layer: "Motions",
  description: "Pick one part of a picture or screen. It lifts off the page, grows, gets a caption and goes back exactly where it was.",
  tags: ["software", "photographs", "screenshot", "screen moves", "detail", "zoom", "callout", "photo", "annotation", "product demo", "full bleed"],
  duration: length,
  poster: 0.6,
  timing: { fps: 60, marks: { lift: 0.7, read: 1.7, back: 3.6 } },
  media: ["Screen"],
  prepare: photos.prepare,
  defaults: { ...props("North face, first light", "Zoom 3.2x", "#101822", "#ffffff", "#ffffff"), target: "0.56,0.22,0.2,0.26" },
  samples: [
    [0.03, "Show the whole picture"],
    [0.16, "Frame the detail"],
    [0.28, "Lift it"],
    [0.6, "Read it close"],
    [0.8, "Return it"],
    [0.97, "Rejoin the picture"],
  ],
  cues: [
    { at: 0.08, sound: "press", gain: 0.3 },
    { at: 0.15, sound: "sweep", gain: 0.16, length: 0.7 },
    { at: 0.86, sound: "latch", gain: 0.3 },
  ],
  draw(c, t, p) {
    const s = t * length,
      image = p.images?.[0] ?? photos.images.alps
    ground(c, p.paper)
    if (!image) return
    const [iw, ih] = dimensions(image),
      fit = p.images?.[0] ? Math.min(1600 / iw, 900 / ih) : Math.max(1600 / iw, 900 / ih),
      [w, h] = [iw * fit, ih * fit],
      [l, tp] = [800 - w / 2, 450 - h / 2],
      [u, v, a, b] = screenBounds(p.target ?? motion.defaults.target!),
      [x, y, bw, bh] = [l + u * w, tp + v * h, a * w, b * h],
      up = soft((s - 0.7) / 1) - soft((s - 3.6) / 0.9),
      k = mix(1, Math.min(900 / bw, 560 / bh), up),
      [cx, cy] = [mix(x + bw / 2, 800, up), mix(y + bh / 2, 420, up)]
    c.drawImage(image, l, tp, w, h)
    alpha(c, up * 0.62, () => ground(c, p.paper))
    const on = step(s, 0.25, 0.55) - step(s, 4.5, 4.9)
    if (on <= 0) return
    at(c, cx, cy, k, 0, () => {
      c.globalAlpha = on
      shade(c, "#000000a0", (44 * up) / k, (18 * up) / k, () => {
        c.fillStyle = p.paper
        c.fillRect(-bw / 2, -bh / 2, bw, bh)
      })
      clipped(c, -bw / 2, -bh / 2, bw, bh, 0, () => c.drawImage(image, l - x - bw / 2, tp - y - bh / 2, w, h))
      c.strokeStyle = p.accent
      c.lineWidth = 2.2 / k
      c.strokeRect(-bw / 2, -bh / 2, bw, bh)
    })
    alpha(c, step(s, 1.5, 1.9) - step(s, 3.4, 3.7), () => {
      const [L, R, y2] = [cx - (bw * k) / 2, cx + (bw * k) / 2, cy + (bh * k) / 2 + 40]
      set(c, p.title, L, y2, 26, p.ink, { font: "book", weight: 500 })
      set(c, p.subtitle, R, y2, 22, p.ink + "c0", { font: "book", italic: true, align: "right" })
      rule(c, L, y2 + 20, L + (R - L) * soft((s - 1.6) / 1), y2 + 20, p.ink + "80", 1)
    })
  },
}
export default motion
