import { artwork } from "../shared/artwork.ts"
import { clamp, cover, mix, type Motion } from "../shared/frame.ts"
import { alpha, clipped, disc, ground, measure, pill, pointer, props, set, shade, soft, step } from "../shared/studio.ts"

const length = 6
const photos = artwork({ dive: new URL("../assets/photos/dive.webp", import.meta.url) })
const motion: Motion = {
  id: "button-to-player",
  name: "Button to Player",
  layer: "Motions",
  description: "A small button widens into a video player and starts your clip. One shape the whole way, with nothing cut in between.",
  tags: ["software", "ui", "button", "video", "player", "expand", "modern", "product demo", "app", "click", "morph", "website"],
  duration: length,
  poster: 0.8,
  timing: { fps: 60, marks: { move: 0.3, press: 1.3, open: 1.4, play: 2.3 } },
  media: ["Video or picture"],
  prepare: photos.prepare,
  defaults: props("Watch the film", "1:42", "#dfe5e8", "#13181b", "#13181b"),
  samples: [
    [0.03, "Show the button"],
    [0.2, "Reach for it"],
    [0.24, "Press"],
    [0.29, "Widen into a player"],
    [0.6, "Play the clip"],
    [0.97, "Keep playing"],
  ],
  cues: [
    { at: 1.3 / length, sound: "press", gain: 0.5 },
    { at: 1.4 / length, sound: "sweep", gain: 0.2, length: 0.7 },
  ],
  draw(c, t, p) {
    const s = t * length,
      type = { font: "quiet", weight: 600 } as const,
      u = clamp((s - 1.4) / 0.95),
      open = u ? 1 - Math.exp(-6.4 * u) * (Math.cos(6 * u) + 0.6 * Math.sin(6 * u)) * (1 - u ** 6) : 0,
      down = step(s, 1.24, 1.32) - step(s, 1.36, 1.5),
      text = measure(c, p.title, 22, type),
      wide = text + 84,
      w = mix(wide, 912, open) * (1 - 0.04 * down),
      h = mix(58, 513, open) * (1 - 0.04 * down),
      x = 800 - w / 2,
      y = 450 - h / 2,
      image = p.images?.[0] ?? photos.images.dive
    ground(c, p.paper)
    shade(c, "#1b2a3340", mix(8, 50, open), mix(3, 22, open), () => pill(c, x, y, w, h, mix(29, 20, open), p.accent))
    alpha(c, step(s, 1.45, 1.8), () =>
      clipped(c, x, y, w, h, mix(29, 20, open), () => {
        const z = mix(1.12, 1, soft((s - 1.4) / 4))
        if (image) cover(c, image, 800 - 456 * z * (w / 912), 450 - 256.5 * z * (w / 912), 912 * z * (w / 912), 513 * z * (w / 912))
        const shadow = c.createLinearGradient(0, y + h - 130, 0, y + h)
        shadow.addColorStop(0, "#0000")
        shadow.addColorStop(1, "#0009")
        c.fillStyle = shadow
        c.fillRect(x, y + h - 130, w, 130)
      }),
    )
    alpha(c, 1 - step(s, 1.36, 1.5), () => {
      c.fillStyle = "#fff"
      c.fill(new Path2D(`M${x + 30} 441l15 9-15 9z`))
      set(c, p.title, x + 56, 457, 22, "#fff", type)
    })
    alpha(c, step(s, 2.2, 2.6), () => {
      const played = clamp((s - 2.3) / 60),
        [l, r, yy] = [x + 28, x + w - 28, y + h - 30]
      pill(c, l, yy, r - l, 4, 2, "#ffffff55")
      pill(c, l, yy, (r - l) * (0.02 + played), 4, 2, "#fff")
      disc(c, l + (r - l) * (0.02 + played), yy + 2, 7, "#fff")
      set(c, "0:0" + Math.floor(clamp(s - 2.3, 0, 9)), l, yy - 14, 17, "#fff", { ...type, weight: 500 })
      set(c, p.subtitle, r, yy - 14, 17, "#fff", { ...type, weight: 500, align: "right" })
    })
    const go = soft((s - 0.2) / 0.9),
      leave = soft((s - 1.9) / 0.9)
    alpha(c, 1 - step(s, 2.4, 2.8), () => pointer(c, mix(1120, 836, go) + leave * 330, mix(720, 462, go) + leave * 300, down, 1.4))
  },
}
export default motion
