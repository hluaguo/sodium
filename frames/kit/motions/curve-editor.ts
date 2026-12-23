import { clamp, mix, type Motion } from "../shared/frame.ts"
import { alpha, disc, ground, path, pill, pointer, props, rule, set, soft, step } from "../shared/studio.ts"

const length = 5
const bezier = (u: number, y1: number, y2: number) => {
  let low = 0,
    high = 1
  for (let i = 0; i < 18; i++) {
    const m = (low + high) / 2,
      x = 3 * (1 - m) ** 2 * m * 0.34 + 3 * (1 - m) * m * m * 0.64 + m ** 3
    if (x < u) low = m
    else high = m
  }
  return 3 * (1 - low) ** 2 * low * y1 + 3 * (1 - low) * low * low * y2 + low ** 3
}
const motion: Motion = {
  id: "curve-editor",
  name: "Curve Editor",
  layer: "Motions",
  description: "Pull one handle and the same move gains a spring. The ball beside the graph shows what changed.",
  tags: ["software", "ui", "animation", "easing", "curve", "graph", "timing", "dark", "small", "product demo"],
  duration: length,
  poster: 0.72,
  timing: { fps: 60, marks: { grab: 0.5, bend: 0.7, play: 2.3, land: 3.4 } },
  defaults: props("Ease", "Position", "#26262b", "#f4f3f0", "#ffd84d"),
  samples: [
    [0.04, "Read the curve"],
    [0.213, "Pull the handle"],
    [0.4, "Overshoot the line"],
    [0.532, "Play the move"],
    [0.68, "Pass the mark"],
    [0.95, "Settle back"],
  ],
  cues: [
    { at: 0.1, sound: "press", gain: 0.3 },
    { at: 0.46, sound: "pluck", note: 64, gain: 0.3 },
    { at: 0.68, sound: "pluck", note: 71, gain: 0.2 },
  ],
  draw(c, t, p) {
    const s = t * length,
      pull = soft((s - 0.7) / 1),
      y2 = mix(1, 1.62, pull),
      [X, Y, w, h] = [520, 300, 360, 320],
      px = (u: number) => X + u * w,
      py = (v: number) => Y + h - v * h * 0.76
    ground(c, p.paper)
    for (let i = 0; i <= 8; i++) rule(c, X + (i * w) / 8, Y - 60, X + (i * w) / 8, Y + h, p.ink + (i % 4 ? "12" : "26"), 1)
    for (let i = 0; i <= 8; i++) rule(c, X, Y - 60 + (i * (h + 60)) / 8, X + w, Y - 60 + (i * (h + 60)) / 8, p.ink + (i % 4 ? "12" : "26"), 1)
    rule(c, X, py(1), X + w, py(1), p.ink + "50", 1)
    const line = Array.from({ length: 90 }, (_, i) => [px(i / 89), py(bezier(i / 89, 0, y2))] as const)
    path(c, line, p.ink, 3)
    const [hx, hy] = [px(0.64), py(y2)]
    rule(c, px(1), py(1), hx, hy, p.accent, 1.6)
    rule(c, px(0), py(0), px(0.34), py(0), p.ink + "80", 1.6)
    disc(c, px(0.34), py(0), 5, p.ink)
    disc(c, hx, hy, 7, p.accent)
    for (const [x, y] of [[px(0), py(0)], [px(1), py(1)]]) pill(c, x - 5, y - 5, 10, 10, 1, p.ink)
    const u = clamp((s - 2.3) / 1.3),
      v = s < 2.3 ? 0 : bezier(u, 0, y2)
    alpha(c, step(s, 2.2, 2.4) - step(s, 3.7, 4), () => {
      rule(c, px(u), Y - 60, px(u), Y + h, p.accent + "90", 1.4)
      disc(c, px(u), py(v), 6, p.accent)
    })
    const track = 1040
    rule(c, track, py(0), track, py(1.2), p.ink + "40", 1.4)
    rule(c, track - 34, py(1), track + 34, py(1), p.ink + "60", 1.4)
    for (let i = 5; i > 0; i--) {
      const q = clamp((s - 2.3 - i * 0.045) / 1.3)
      if (s > 2.3 && u < 1) disc(c, track, py(bezier(q, 0, y2)), 17, p.accent + "18")
    }
    disc(c, track, py(v), 17, p.accent)
    const type = { font: "mono", weight: 400 } as const
    set(c, p.title, X, Y - 116, 19, p.ink, type)
    set(c, "0.34, 0, 0.64, " + y2.toFixed(2), X + w, Y - 116, 19, p.accent, { ...type, align: "right" })
    set(c, p.subtitle, track, Y + h + 38, 17, p.ink + "a0", { ...type, align: "center" })
    const go = soft(s / 0.5),
      away = soft((s - 1.9) / 0.6)
    pointer(c, mix(980, hx + 3, go) + away * 90, mix(620, hy + 3, go) + away * 130, step(s, 0.5, 0.6) - step(s, 1.7, 1.8), 1.3)
  },
}
export default motion
