import { type Cue } from "../shared/frame.ts"
import { disc, ground, noise, path, rule, set } from "../shared/studio.ts"
import { clock, framework } from "../shared/music.ts"

/** For three pulses the gaps are 35, 33, 29. Extend that curve to any count.
 * The final interval leads to the following downbeat without doubling it. */
export function ratchet(start: number, end: number, count: number) {
  if (!Number.isInteger(count) || count < 1 || count > 32 || !(end > start))
    throw new Error("Give the ratchet a positive span and 1 to 32 pulses.")
  const weights = Array.from({ length: count }, (_, i) => {
    const x = (2 * i) / Math.max(1, count - 1)
    return 35 - x - x * x
  })
  const unit = (end - start) / weights.reduce((a, b) => a + b, 0)
  let time = start
  return weights.map((weight) => {
    const at = time
    const interval = unit * weight
    time += interval
    return { at, interval }
  })
}
export default framework({
  id: "cut-ratchet",
  name: "Cut Ratchet",
  role: "drums",
  description:
    "Fit an accelerating series of taps between cuts. Three taps leave gaps in a 35 / 33 / 29 ratio. Every new interval starts on picture.",
  tags: ["acceleration", "transient", "pulse", "edit", "compression", "percussion", "timing", "stutter"],
  inputs: ["Cut times in seconds", "Pulse count per interval", "Percussion voice and density"],
  voices: ["tick", "hat", "shaker", "switch", "clap", "brush", "keys"],
  prompt:
    "Pass my cuts and choose pulses per span. Use three for a measured acceleration, or raise the count to build a roll. Keep a quarter of each interval dry.",
  defaults: { title: "35 / 33 / 29", subtitle: "Recorder 2, feed 60 mm/s", paper: "#e9f1e3", ink: "#1d2b55", accent: "#7fb894" },
  poster: 0.45,
  samples: [
    [0.004, "Start on picture"],
    [0.135, "Narrow the gap"],
    [0.27, "Compress"],
    [0.375, "Restart"],
    [0.639, "Approach"],
    [0.75, "Land"],
  ],
  write(plan) {
    const cues: Cue[] = []
    const { beat } = clock(plan)
    for (const [i, start] of plan.cuts.entries()) {
      const end = plan.cuts[i + 1] ?? plan.duration
      const n = Math.min(plan.pulses ?? 3, Math.max(1, Math.floor((end - start) / Math.min(0.035, beat * 0.11))))
      for (const [j, { at, interval }] of ratchet(start, end, n).entries()) {
        const u = j / n
        cues.push({
          at,
          sound: "tick",
          length: Math.min(0.094, interval * 0.7),
          gain: (j ? 0.32 + 0.3 * u : 0.71) * (0.5 + 0.5 * plan.density),
          pitch: -4 + u * 11,
          room: 0,
          pan: (i % 2 ? 1 : -1) * (0.41 - 0.82 * u),
        })
      }
    }
    return cues
  },
  diagram(c, t, p, cues) {
    ground(c, p.paper)
    const speed = 1500,
      pen = 1210,
      offset = (t * speed) % 50
    for (let i = -1; i < 34; i++) rule(c, i * 50 - offset + 50, 90, i * 50 - offset + 50, 810, p.accent + (Math.round(i + (t * speed) / 50 - offset / 50) % 5 ? "60" : "c0"), 1.2)
    for (let i = 0; i <= 18; i++) rule(c, 0, 90 + i * 40, 1600, 90 + i * 40, p.accent + (i % 3 ? "60" : "c0"), 1.2)
    for (const y of [44, 856]) for (let i = -1; i < 34; i++) disc(c, i * 50 - offset + 50, y, 9, "#c9d3c3")
    const height = (u: number) => {
      let y = 2.4 * Math.sin(u * 160) * noise(u * 60, 2)
      for (const q of cues) {
        const age = u - q.at
        if (age > 0 && age < 0.12) y += Math.exp(-age * 62) * Math.sin(age * 620) * q.gain! * 430
      }
      return y
    }
    path(c, Array.from({ length: Math.ceil(pen / 1.5) }, (_, i) => [i * 1.5, 450 - height(t - (pen - i * 1.5) / speed)] as const), p.ink, 2.4)
    for (const [i, q] of cues.entries()) {
      const x = pen + (q.at - t) * speed,
        next = cues[i + 1]?.at ?? 1,
        end = pen + (next - t) * speed
      if (next > t || end < 0) continue
      rule(c, x + 5, 700, end - 5, 700, p.ink, 1.6)
      for (const at of [x + 5, end - 5]) rule(c, at, 690, at, 710, p.ink, 1.6)
      set(c, p.title.split(" / ")[i % 3] ?? "", (x + end) / 2, 740, 24, p.ink, { font: "typewriter", align: "center" })
    }
    const y = 450 - height(t)
    c.lineCap = "round"
    rule(c, 1600, 610, pen + 26, y + 4, "#5a5f66", 9)
    rule(c, pen + 30, y + 6, pen, y, "#b2342b", 7)
    set(c, p.subtitle, 48, 834, 17, "#5c9472", { font: "typewriter" })
  },
})
