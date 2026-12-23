import { TAU, mix, type Motion } from "../shared/frame.ts"
import { clock, disc, ground, measure, pill, props, rule, set, shade, soft } from "../shared/studio.ts"

const length = 8
const peak = 14.634
const tide = (h: number) => 3.1 + 1.96 * Math.cos(((h - peak) / 12.42) * TAU) + 0.24 * Math.cos(((h - peak) / 24.84) * TAU)
const L = 330,
  R = 1270,
  top = 448,
  floor = 668
const X = (h: number) => L + ((h - 6) / 18) * (R - L)
const Y = (v: number) => floor - ((v - 0.6) / 5) * (floor - top)
const motion: Motion = {
  id: "tide-curve",
  name: "Tide Curve",
  layer: "Motions",
  description: "A finished product screen with nothing around it. Scrub the day and every figure follows the point.",
  tags: ["charts", "interface", "app", "chart", "line chart", "scrub", "weather", "dashboard", "minimal", "product", "ui"],
  duration: length,
  poster: 0.8,
  timing: { fps: 60, marks: { scrub: 0.8, high: 6 } },
  defaults: props("Saltby Harbour", "Tuesday 22 February", "#fbfbfa", "#16181a", "#0a8f84"),
  samples: [
    [0.05, "Start before breakfast"],
    [0.28, "Leave low water"],
    [0.42, "Climb the curve"],
    [0.58, "Pass noon"],
    [0.75, "Reach high water"],
    [0.95, "Read the height"],
  ],
  cues: [
    { at: 0.1, sound: "brush", length: 5, gain: 0.1 },
    { at: 0.75, sound: "glass", note: 72, gain: 0.26 },
  ],
  draw(c, t, p) {
    const s = t * length,
      h = mix(9.1, peak, soft((s - 0.8) / 5.2)),
      v = tide(h),
      dim = p.ink + "88"
    ground(c, p.paper)
    set(c, p.title, L, 250, 21, p.ink, { weight: 560, track: -0.2 })
    set(c, p.subtitle, L, 278, 18, dim, { weight: 420 })
    const number = { weight: 320, track: -4 }
    set(c, v.toFixed(1), L - 4, 378, 88, p.ink, number)
    set(c, "m", L + measure(c, v.toFixed(1), 88, number) + 4, 378, 30, dim)
    const left = Math.max(0, Math.round((peak - h) * 60))
    for (const [x, label, value] of [[860, "High water", clock(peak * 60)], [1008, "Low water", "20:50"], [1150, "Time to high", left ? Math.floor(left / 60) + " h " + String(left % 60).padStart(2, "0") : "Now"]] as const) {
      set(c, label, x, 350, 17, dim, { weight: 430 })
      set(c, value, x, 378, 24, value === "Now" ? p.accent : p.ink, { weight: 520, track: -0.4 })
    }
    for (const m of [1, 3, 5]) {
      rule(c, L, Y(m), R, Y(m), p.ink + "14", 1.4)
      set(c, m + " m", R, Y(m) - 8, 15, p.ink + "60", { weight: 430, align: "right" })
    }
    for (let q = 6; q <= 24; q += 3)
      if (Math.abs(q - h) > 0.95) set(c, String(q % 24).padStart(2, "0"), X(q), 712, 16, p.ink + "60", { weight: 430, align: q === 6 ? "left" : q === 24 ? "right" : "center" })
    const curve = (a: number, b: number) => {
      for (let q = a; q < b; q += 0.05) c.lineTo(X(q), Y(tide(q)))
      c.lineTo(X(b), Y(tide(b)))
    }
    const wash = c.createLinearGradient(0, top, 0, floor)
    wash.addColorStop(0, p.accent + "36")
    wash.addColorStop(1, p.accent + "00")
    c.beginPath()
    c.moveTo(L, floor)
    curve(6, h)
    c.lineTo(X(h), floor)
    c.fillStyle = wash
    c.fill()
    c.lineJoin = c.lineCap = "round"
    c.beginPath()
    curve(h, 24)
    c.strokeStyle = p.ink + "2c"
    c.lineWidth = 2.6
    c.stroke()
    c.beginPath()
    curve(6, h)
    c.strokeStyle = p.accent
    c.lineWidth = 3.2
    c.stroke()
    rule(c, X(h), Y(v) + 10, X(h), 690, p.ink, 1.3)
    shade(c, p.ink + "44", 12, 3, () => disc(c, X(h), Y(v), 11, "#fff"))
    disc(c, X(h), Y(v), 5.4, p.accent)
    pill(c, X(h) - 34, 690, 68, 31, 16, p.ink)
    set(c, clock(h * 60 + 0.01), X(h), 711, 17, p.paper, { weight: 560, align: "center" })
  },
}
export default motion
