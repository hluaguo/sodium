import { clamp, mix, type Motion } from "../shared/frame.ts"
import { alpha, ground, measure, pill, pointer, props, rgb, set, spring, step } from "../shared/studio.ts"

const length = 7
const motion: Motion = {
  id: "remind-me",
  name: "Remind Me",
  layer: "Motions",
  description: "One button in a dark room. It takes the press, shrinks to think and opens as the notification it promised.",
  tags: ["software", "button", "notification", "morph", "click", "toast", "dark", "interface", "loading", "minimal", "ui"],
  duration: length,
  poster: 0.72,
  timing: { fps: 60, marks: { press: 1.75, think: 2, open: 2.75 } },
  defaults: props("Remind me", "High tide in 20 min / Saltby, 5.3 m at 14:38", "#0b0b0c", "#f7f7f5", "#2f62ff"),
  samples: [
    [0.06, "Show one button"],
    [0.25, "Press it"],
    [0.34, "Shrink to a spinner"],
    [0.42, "Spring open"],
    [0.52, "Fill in the message"],
    [0.9, "Let it sit"],
  ],
  cues: [
    { at: 0.25, sound: "press", gain: 0.5 },
    { at: 0.4, sound: "pop", gain: 0.3 },
    { at: 0.45, sound: "bell", note: 76, gain: 0.24, room: 0.4 },
  ],
  draw(c, t, p) {
    const s = t * length,
      down = step(s, 1.75, 1.87) - step(s, 1.95, 2.11),
      close = step(s, 2, 2.34),
      open = spring((s - 2.75) / 0.62)
    ground(c, p.paper)
    const [head, body = ""] = p.subtitle.split("/").map((v) => v.trim()),
      label = { weight: 560, track: -0.6 },
      wide = Math.max(measure(c, head, 21, { weight: 600 }), measure(c, body, 17, { weight: 430 })) + 190,
      w = mix(mix(measure(c, p.title, 24, label) + 68, 58, close), wide, open),
      h = mix(58, 96, open),
      r = mix(29, 25, clamp(open))
    c.save()
    c.translate(800, 450)
    c.scale(1 - 0.05 * down, 1 - 0.05 * down)
    const glow = c.createRadialGradient(0, 30, 5, 0, 30, 330),
      tint = rgb(p.accent).join(",")
    glow.addColorStop(0, `rgba(${tint},${0.3 * clamp(open)})`)
    glow.addColorStop(1, `rgba(${tint},0)`)
    c.fillStyle = glow
    c.fillRect(-400, -330, 800, 700)
    pill(c, -w / 2, -h / 2, w, h, r, p.ink)
    c.clip()
    alpha(c, 1 - step(s, 1.95, 2.1), () => set(c, p.title, 0, 8, 24, p.paper, { ...label, align: "center" }))
    alpha(c, step(s, 2.1, 2.3) * (1 - step(s, 2.75, 2.9)), () => {
      c.strokeStyle = p.paper
      c.lineWidth = 3
      c.lineCap = "round"
      c.beginPath()
      c.arc(0, 0, 11.5, s * 7, s * 7 + 4)
      c.stroke()
    })
    const show = step(s, 3, 3.4),
      x = -wide / 2
    if (show) {
      c.globalAlpha = show
      pill(c, x + 16, -32, 64, 64, 15, p.accent)
      c.save()
      c.clip()
      for (const [j, color] of ["#ffffff55", "#ffffff88", "#ffffff"].entries()) {
        c.fillStyle = color
        c.beginPath()
        c.moveTo(x + 16, 36)
        for (let q = 0; q <= 64; q += 2) c.lineTo(x + 16 + q, mix(36, [-2, 7, 17][j], step(s, 3.1 + j * 0.09, 3.9 + j * 0.09)) + 3.6 * Math.sin(q / 10 + s * 2.1 + j * 1.7))
        c.lineTo(x + 80, 36)
        c.fill()
      }
      c.restore()
      const rise = (delay: number, draw: (dy: number) => void) => {
        const e = step(s, 3.05 + delay, 3.47 + delay)
        c.globalAlpha = e
        draw(6 * (1 - e))
      }
      rise(0, (d) => set(c, head, x + 96, -5 + d, 21, p.paper, { weight: 600, track: -0.5 }))
      rise(0.09, (d) => set(c, body, x + 96, 21 + d, 17, p.paper + "90", { weight: 430, track: -0.2 }))
      rise(0.18, (d) => set(c, "now", wide / 2 - 20, -6 + d, 15, p.paper + "66", { weight: 430, align: "right" }))
    }
    c.restore()
    const reach = step(s, 0.5, 1.55)
    alpha(c, 1 - step(s, 2.35, 2.7), () => pointer(c, mix(980, 838, reach), mix(610, 462, reach), down, 1.2))
  },
}
export default motion
