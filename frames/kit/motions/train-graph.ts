import { clamp, mix, type Motion } from "../shared/frame.ts"
import { alpha, baked, disc, measure, path, props, random, rule, set, sheet, step, stock } from "../shared/studio.ts"

const length = 9
const stations = [["Vellin", 0], ["Orme", 0.07], ["Sainte-Aude", 0.17], ["Bracq", 0.24], ["Marlieu", 0.38], ["Tessy", 0.47], ["Aubrel", 0.55], ["Corvane", 0.71], ["Le Puy-Noir", 0.8], ["Astre", 0.91], ["Port-Vance", 1]] as const
const L = 226,
  R = 1520,
  T = 124,
  B = 800
const X = (hour: number) => L + ((hour - 5) / 19) * (R - L)
const Y = (along: number) => T + along * (B - T)
type Run = [number, number][]
function run(depart: number, hours: number, down: boolean, stops: number): Run {
  const line: Run = []
  let clock = depart
  const order = down ? stations : [...stations].reverse()
  for (const [i, [, at]] of order.entries()) {
    if (i) clock += Math.abs(at - order[i - 1][1]) * hours
    line.push([clock, at])
    if (i && i < order.length - 1 && i % stops === 0) line.push([(clock += 0.13), at])
  }
  return line
}
const table = baked(() => {
  const r = random(12),
    runs: Run[] = []
  for (let i = 0; i < 46; i++) runs.push(run(4.2 + i * 0.4 + r() * 0.25, [2.4, 4.1, 6.4][Math.floor(r() * 3)], i % 2 === 0, 1 + Math.floor(r() * 4)))
  return runs
})
const night = run(9.2, 5.4, true, 3)
const base = baked((ink: string) => {
  const [canvas, c] = sheet()
  const type = { font: "times" } as const
  for (const [name, at] of stations) {
    rule(c, L, Y(at), R, Y(at), ink, 0.9)
    set(c, name, L - 16, Y(at) + 6, 19, ink, { ...type, align: "right" })
  }
  for (let q = 5 * 6; q <= 24 * 6; q++) {
    c.globalAlpha = q % 6 ? (q % 3 ? 0.16 : 0.34) : 0.8
    rule(c, X(q / 6), T, X(q / 6), B, ink, q % 6 ? 0.7 : 1.1)
    c.globalAlpha = 1
    if (q % 6) continue
    const h = q / 6
    for (const y of [T - 14, B + 28]) set(c, h === 12 ? "Noon" : h === 24 ? "Midnight" : String(h % 12), X(h), y, 18, ink, { ...type, align: "center", italic: h % 12 === 0 })
  }
  c.strokeStyle = ink
  c.lineWidth = 2
  c.strokeRect(L, T, R - L, B - T)
  return canvas
})
const motion: Motion = {
  id: "train-graph",
  name: "Train Graph",
  layer: "Motions",
  description: "A whole day of trains as slanted lines, the way French railways planned them in 1885. Steeper is faster. One service runs in red.",
  tags: ["charts", "1885", "timetable", "railway", "schedule", "data", "chart", "dense", "engraving", "history", "travel", "lines"],
  duration: length,
  poster: 0.72,
  timing: { fps: 60, marks: { day: 0.3, express: 3.4, arrive: 7.4 } },
  defaults: props("Vellin to Port-Vance", "The 9.12, arriving 14.59", "#f1ece0", "#26221d", "#c3271b"),
  samples: [
    [0.03, "Rule the hours"],
    [0.16, "Fill the morning"],
    [0.34, "Finish the day"],
    [0.48, "Send the red service"],
    [0.72, "Cross the other trains"],
    [0.92, "Reach the coast"],
  ],
  cues: [
    { at: 0.03, sound: "brush", length: 2.6, gain: 0.14 },
    { at: 0.38, sound: "bell", note: 79, gain: 0.2, room: 0.5 },
    { at: 0.4, sound: "motor", length: 3.6, gain: 0.08, pitch: -10 },
    { at: 0.82, sound: "bell", note: 72, gain: 0.2, room: 0.5 },
  ],
  draw(c, t, p) {
    const s = t * length
    c.drawImage(stock(p.paper, 9, 5), 0, 0, 1600, 900)
    c.drawImage(base(p.ink), 0, 0)
    c.save()
    c.beginPath()
    c.rect(L, T, R - L, B - T)
    c.clip()
    const day = X(mix(4, 24.4, clamp((s - 0.3) / 2.8)))
    c.beginPath()
    c.rect(0, 0, day, 900)
    c.save()
    c.clip()
    c.lineJoin = "round"
    c.globalAlpha = mix(0.85, 0.4, step(s, 3.4, 4.2))
    for (const line of table()) path(c, line.map(([h, at]) => [X(h), Y(at)] as const), p.ink, 1.25)
    c.restore()
    const until = mix(night[0][0], night.at(-1)![0], clamp((s - 3.4) / 4)),
      trail: [number, number][] = []
    if (s > 3.4) {
      for (const [i, [h, at]] of night.entries()) {
        if (h <= until) trail.push([X(h), Y(at)])
        else {
          const [h0, a0] = night[i - 1]
          trail.push([X(until), Y(mix(a0, at, (until - h0) / (h - h0)))])
          break
        }
      }
      path(c, trail, p.accent, 3.4)
      disc(c, ...trail.at(-1)!, 6, p.accent)
    }
    c.restore()
    const type = { font: "times" } as const
    set(c, p.title, L, 62, 30, p.ink, type)
    alpha(c, step(s, 3.5, 4.2), () => set(c, p.subtitle, L + measure(c, p.title, 30, type) + 18, 62, 22, p.accent, { ...type, italic: true }))
  },
}
export default motion
