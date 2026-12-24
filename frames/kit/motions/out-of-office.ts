import { artwork } from "../shared/artwork.ts"
import { clamp, cover, mix, type Motion } from "../shared/frame.ts"
import { alpha, clipped, disc, ground, measure, pill, props, set, shade, soft, spring, step } from "../shared/studio.ts"

const length = 6
const photos = artwork({ sky: new URL("../assets/photos/poppies.webp", import.meta.url) })
const type = { font: "serif", weight: 380, track: -5 } as const
const motion: Motion = {
  id: "out-of-office",
  name: "Out of Office",
  layer: "Motions",
  description: "A switch sits in the gap of a sentence. Turn it on and it lays down the missing word, then opens onto your photo. Put a slash where the switch goes.",
  tags: ["software", "switch", "toggle", "photographs", "headline", "sentence", "reveal", "holiday", "launch", "setting", "serif", "on"],
  duration: length,
  poster: 0.62,
  timing: { fps: 60, marks: { control: 0.55, press: 1.45, slide: 1.6, open: 1.95, note: 3.3 } },
  media: ["Photo"],
  prepare: photos.prepare,
  defaults: props("Out of / office", "Back on Monday", "#d5d7d3", "#22262a", "#f0401c"),
  samples: [
    [0.05, "Start the sentence"],
    [0.2, "Wait with the switch off"],
    [0.3, "Slide it across"],
    [0.37, "Open onto the photo"],
    [0.47, "Fill the frame"],
    [0.85, "Hold the line"],
  ],
  cues: [
    { at: 0.55 / length, sound: "pop", gain: 0.2 },
    { at: 1.6 / length, sound: "switch", gain: 0.5 },
    { at: 1.95 / length, sound: "sweep", gain: 0.2, length: 1 },
  ],
  draw(c, t, p) {
    const s = t * length,
      [lead, rest = ""] = p.title.split("/").map((part) => part.trim()),
      size = Math.min(158, (1360 / (measure(c, lead + rest, 158, type) + 360)) * 158),
      set1 = { ...type, track: size * -0.03 },
      gap = size * 0.24,
      th = size * 0.72,
      tw = th * 1.78,
      one = measure(c, lead, size, set1),
      two = measure(c, rest, size, set1),
      show = clamp((s - 0.55) / 0.42),
      on = soft((s - 1.6) / 0.42),
      word = 1 - (1 - clamp((s - 1.72) / 0.55)) ** 3,
      open = clamp((s - 1.95) / 1.05),
      bloom = open < 0.5 ? 8 * open ** 4 : 1 - (-2 * open + 2) ** 4 / 2,
      total = one + soft(show) * (gap + tw) + word * (gap + two),
      x = 800 - total / 2,
      y = 450 + size * 0.24,
      sx = x + one + gap,
      sy = y - size * 0.3 - th / 2,
      image = p.images?.[0] ?? photos.images.sky
    const words = (color: string) => {
      alpha(c, step(s, 0.02, 0.3), () => set(c, lead, x, y, size, color, set1))
      if (!word) return
      c.save()
      c.beginPath()
      c.rect(sx + tw - th * 0.14, 0, 1600, 900)
      c.clip()
      set(c, rest, sx + tw + gap - (1 - word) * (two + gap), y, size, color, set1)
      c.restore()
    }
    ground(c, p.paper)
    words(p.ink)
    if (bloom && image) {
      const l = mix(sx, -40, bloom),
        r = mix(sx + tw, 1640, bloom),
        u = mix(sy, -40, bloom),
        d = mix(sy + th, 940, bloom),
        z = mix(1.42, 1.22, soft((s - 1.95) / 1.6)) + 0.012 * Math.max(0, s - 3)
      clipped(c, l, u, r - l, d - u, mix(th / 2, 60, bloom), () => {
        cover(c, image, 800 - 800 * z, 450 - 450 * z, 1600 * z, 900 * z)
        words("#fff")
      })
    }
    if (!show) return
    const press = step(s, 1.45, 1.58) - step(s, 1.78, 2.02),
      k = mix(0.6, 1, spring(show, 1.8))
    alpha(c, clamp(show * 3), () => {
      c.translate(sx + tw / 2, sy + th / 2)
      c.scale(k, k)
      c.translate(-tw / 2, -th / 2)
      pill(c, 0, 0, tw, th, th, "#9da29f")
      const pad = th * 0.075,
        d = th - pad * 2,
        w = d * (1 + 0.2 * press),
        knob = mix(pad, tw - pad - w, on)
      clipped(c, 0, 0, tw, th, th, () => {
        c.fillStyle = p.accent
        c.fillRect(0, 0, on < 1 ? (knob + w / 2) * Math.min(1, on * 12) : tw, th)
      })
      shade(c, "#0000003d", 14, 5, () => pill(c, knob, pad, w, d, d, "#fff"))
    })
    const note = step(s, 3.3, 3.8)
    alpha(c, note, () => {
      const wide = measure(c, p.subtitle, 36, { font: "serif", weight: 420 })
      disc(c, 800 - wide / 2 - 9, 800 - 10 * note, 5.5, p.accent)
      shade(c, "#00000099", 16, 1, () => set(c, p.subtitle, 800 - wide / 2 + 12, 811 - 10 * note, 36, "#fff", { font: "serif", weight: 420 }))
    })
  },
}
export default motion
