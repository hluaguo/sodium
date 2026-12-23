import { TAU, clamp, mix, type Motion } from "../shared/frame.ts"
import { alpha, disc, fitted, ground, measure, path, pill, props, set, shade, soft, step } from "../shared/studio.ts"

const length = 7
const motion: Motion = {
  id: "question-field",
  name: "Question Field",
  layer: "Motions",
  description: "A small search field takes a question and opens just enough to hold the answer. The rest of the frame stays empty.",
  tags: ["software", "search", "input", "answer", "assistant", "prompt", "minimal", "interface", "typing"],
  duration: length,
  poster: 0.78,
  timing: { fps: 60, marks: { type: 0.7, send: 2.4, answer: 3 } },
  defaults: props("High tide at Saltby?", "14:38 / 5.3 m", "#ffffff", "#17181b", "#2f62ff"),
  samples: [
    [0.06, "Hold the empty field"],
    [0.2, "Type the question"],
    [0.345, "Press send"],
    [0.41, "Open for the answer"],
    [0.55, "Trace the tide"],
    [0.78, "Leave it on screen"],
  ],
  cues: [
    { at: 0.1, sound: "keys", gain: 0.24, length: 1.5 },
    { at: 0.343, sound: "press", gain: 0.36 },
    { at: 0.43, sound: "glass", pitch: -5, gain: 0.2 },
  ],
  draw(c, t, p) {
    const s = t * length,
      type = { weight: 450, track: -0.4 }
    ground(c, p.paper)
    const size = fitted(c, p.title, 25, 620, type),
      full = measure(c, p.title, size, type)
    const n = Math.floor(clamp((s - 0.7) / 1.5) * p.title.length),
      go = step(s, 2.6, 3.05)
    const closed = Math.max(300, full + 112),
      w = mix(closed, Math.max(372, full + 48), go),
      h = mix(58, 122, go),
      y = mix(450, 422, go),
      x = 800 - w / 2,
      r = mix(29, 26, go)
    shade(c, p.ink + "14", 26, 8, () => pill(c, x, y - 29, w, h, r, p.paper))
    c.strokeStyle = p.ink + "1c"
    c.lineWidth = 1.5
    c.beginPath()
    c.roundRect(x, y - 29, w, h, r)
    c.stroke()
    const typed = p.title.slice(0, n)
    set(c, typed, x + 24, y + 8, size, go > 0.5 ? p.ink + "88" : p.ink, type)
    if (s < 2.6 && ((s * 1.7) % 1 < 0.6 || (n > 0 && n < p.title.length)))
      pill(c, x + 27 + measure(c, typed, size, type), y - 14, 2.4, 29, 0, p.accent)
    alpha(c, 1 - go, () => {
      const push = step(s, 2.33, 2.42) - step(s, 2.48, 2.6)
      alpha(c, n === p.title.length ? 1 : 0.28, () => disc(c, x + w - 29, y, 17 * (1 - 0.14 * push), p.ink))
      c.lineCap = c.lineJoin = "round"
      path(c, [[x + w - 29, y + 7], [x + w - 29, y - 7]], p.paper, 2.6)
      path(c, [[x + w - 35, y - 1], [x + w - 29, y - 7], [x + w - 23, y - 1]], p.paper, 2.6)
    })
    const show = step(s, 3, 3.4)
    if (!show) return
    const [lead, rest = ""] = p.subtitle.split("/").map((v) => v.trim())
    let left = x + 24
    alpha(c, show, () => {
      left += set(c, lead, left, y + 76 - 8 * show, 30, p.ink, { weight: 600, track: -0.8 }) + 12
      set(c, rest, left, y + 76 - 8 * show, 30, p.ink + "88", { weight: 420, track: -0.6 })
    })
    const u = soft((s - 3.1) / 1.1),
      from = x + w - 134
    const wave = (i: number): [number, number] => [from + i * 110, y + 58 + 13 * Math.cos(i * TAU)]
    const run = (until: number) => Array.from({ length: Math.round(until * 60) + 1 }, (_, i) => wave(i / 60))
    c.lineCap = "round"
    path(c, run(1), p.ink + "22", 2.6)
    path(c, run(u / 2), p.accent, 2.6)
    disc(c, ...wave(u / 2), 4.6, p.accent)
  },
}
export default motion
