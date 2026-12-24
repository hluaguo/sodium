import { clamp, mix, type Motion } from "../shared/frame.ts"
import { pair } from "../shared/pair.ts"
import { alpha, clipped, measure, pill, pointer, set, shade, soft, spring, step } from "../shared/studio.ts"

const length = 3.4
const shots = pair(new URL("../assets/photos/neon.webp", import.meta.url), new URL("../assets/photos/lamp.webp", import.meta.url))
const type = { font: "display", weight: 620, track: -0.8 } as const
const cx = 800,
  cy = 640
const motion: Motion = {
  id: "through-button",
  name: "Through the Button",
  layer: "Transitions",
  description: "Your call to action is the way into the next shot. The pointer presses it, sweeps the label off and the camera goes in.",
  tags: ["software", "photographs", "transition", "button", "click", "call to action", "pointer", "zoom", "camera", "launch", "product demo", "mask"],
  duration: length,
  poster: 0.53,
  timing: { fps: 60, marks: { button: 0.15, press: 1.1, sweep: 1.24, enter: 1.62, arrive: 2.6 } },
  media: ["From", "To"],
  prepare: shots.prepare,
  fields: ["title", "paper", "ink"],
  defaults: { ...shots.defaults, title: "Come in", paper: "#fff3dc", ink: "#1c1712" },
  samples: [
    [0.03, "Hold the first shot"],
    [0.25, "Reach for the button"],
    [0.335, "Press"],
    [0.43, "Sweep the label off"],
    [0.6, "Go in"],
    [0.95, "Hold the next shot"],
  ],
  cues: [
    { at: 0.15 / length, sound: "pop", gain: 0.2 },
    { at: 1.1 / length, sound: "press", gain: 0.5 },
    { at: 1.55 / length, sound: "rise", gain: 0.24, length: 1 },
  ],
  draw(c, t, p) {
    const s = t * length,
      show = clamp((s - 0.15) / 0.4),
      down = step(s, 1.1, 1.18) - step(s, 1.22, 1.36),
      sweep = clamp((s - 1.24) / 0.4) ** 1.5,
      fly = clamp((s - 1.62) / 0.98),
      z = Math.exp(3.1 * (fly < 0.5 ? 2 * fly * fly : 1 - 2 * (1 - fly) ** 2)),
      text = measure(c, p.title, 44, type),
      w = Math.max(290, text + 156),
      h = 108,
      gone = soft(fly * 1.9),
      ox = mix(cx, 800, gone),
      oy = mix(cy, 450, gone),
      tip = cx - w / 2 + 30 + sweep * (w + 30),
      edge = mix(cx - w / 2, tip, step(s, 1.2, 1.3))
    if (fly >= 1) return shots.to(c, p, mix(1.03, 1, soft((s - 2.6) / 0.6)))
    c.save()
    c.translate(ox, oy)
    c.scale(z, z)
    c.translate(-cx, -cy)
    shots.from(c, p, 1)
    c.restore()
    if (!show) return
    const k = mix(0.7, 1, spring(show, 1.7)) * (1 - 0.06 * down) * z,
      bw = w * k,
      bh = h * k,
      x = ox - bw / 2,
      y = oy - bh / 2
    alpha(c, clamp(show * 3), () => {
      shade(c, "#00000080", 30, 12, () => pill(c, x, y, bw, bh, bh, p.paper))
      clipped(c, x, y, bw, bh, bh, () => {
        c.save()
        c.beginPath()
        c.rect(0, 0, fly ? 1600 : edge, 900)
        c.clip()
        if (sweep > 0) {
          const wide = Math.max(mix((w * 1.1) / 1600, 1.03, soft(fly * 1.1)), Math.min(1.03, (bw * 1.04) / 1600))
          c.translate(ox, oy)
          c.scale(wide, wide)
          c.translate(-800, -450)
          shots.to(c, p)
        }
        c.restore()
        if (!fly) set(c, p.title, Math.max(cx - text / 2, tip + 14), cy + 15, 44, p.ink, type)
      })
      if (!sweep) return
      c.strokeStyle = p.paper
      c.lineWidth = 3.5
      c.beginPath()
      c.roundRect(x, y, bw, bh, bh / 2)
      c.stroke()
    })
    const reach = soft((s - 0.45) / 0.6),
      past = 260 * clamp((s - 1.62) / 0.25)
    alpha(c, step(s, 0.4, 0.6) * (1 - step(s, 1.66, 1.84)), () =>
      pointer(c, mix(430, tip, reach) + past, mix(800, cy + 6, reach) + past * 0.2, down, 1.7),
    )
  },
}
export default motion
