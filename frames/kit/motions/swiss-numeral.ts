import { mix, type Motion } from "../shared/frame.ts"
import { fitted, ground, measure, props, set, soft, step } from "../shared/studio.ts"

const length = 6
const big = { font: "swiss", weight: 700, track: -56 } as const
const motion: Motion = {
  id: "swiss-numeral",
  name: "Swiss Numeral",
  layer: "Motions",
  description: "A number so large it leaves the poster. It rolls up from zero while the details hold still on a four-column grid.",
  tags: ["posters", "swiss", "international style", "1968", "number", "count", "poster", "grid", "loud", "big type", "exhibition", "statistic"],
  duration: length,
  poster: 0.8,
  timing: { fps: 60, marks: { roll: 0.5, stop: 3.6 } },
  defaults: props("24", "Twenty-four chairs / An exhibition of seating / 3 June to 30 August / Museum for Useful Things", "#e30a17", "#ffffff", "#161616"),
  samples: [
    [0.02, "Start at zero"],
    [0.2, "Roll the ones"],
    [0.34, "Roll the tens"],
    [0.48, "Slow the numeral"],
    [0.64, "Stop on twenty-four"],
    [0.95, "Hold the poster"],
  ],
  cues: [
    ...Array.from({ length: 15 }, (_, i) => ({ at: 0.1 + 0.5 * (1 - (1 - i / 15) ** 1.8), sound: "tick" as const, gain: 0.3, pitch: -4 })),
    { at: 0.6, sound: "kick", gain: 0.5 },
  ],
  draw(c, t, p) {
    const s = t * length,
      digits = [...p.title],
      size = fitted(c, p.title, 1180, 1640, big),
      track = (big.track * size) / 1180,
      type = { ...big, track }
    ground(c, p.paper)
    let x = 1600 + 24 - measure(c, p.title, size, type) - track
    for (const [i, digit] of digits.entries()) {
      const wide = measure(c, digit, size, type)
      if (/\d/.test(digit)) {
        const turns = Number(digit) + (digits.length - 1 - i === 0 ? 20 : 10 * Math.max(0, digits.length - 1 - i - 1)),
          at = mix(0, turns, 1 - (1 - soft((s - 0.5) / 3.1)) ** 1.7),
          low = Math.floor(at)
        for (const n of [low, low + 1]) set(c, String(n % 10), x + wide / 2, 1010 + (n - at) * size * 0.98, size, p.ink, { ...big, track: 0, align: "center" })
      } else set(c, digit, x, 1010, size, p.ink, type)
      x += wide
    }
    const text = { font: "swiss", weight: 600, track: -0.5 } as const
    for (const [i, line] of p.subtitle.split("/").entries()) {
      const u = step(s, 0.2 + i * 0.14, 0.5 + i * 0.14)
      c.globalAlpha = u
      set(c, line.trim(), 48, 74 + i * 33, 27, i ? p.accent : p.ink, text)
    }
    c.globalAlpha = 1
  },
}
export default motion
