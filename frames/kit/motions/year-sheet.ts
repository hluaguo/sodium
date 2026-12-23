import { TAU, mix, type Motion } from "../shared/frame.ts"
import { ground, props, set, step } from "../shared/studio.ts"

const length = 8
const days = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const range = (day: number) =>
  0.5 + 0.3 * Math.cos((TAU * (day - 52)) / 14.765) + 0.12 * Math.cos((TAU * (day - 52)) / 27.55) + 0.08 * Math.cos((TAU * (day - 80)) / 182.6)
const X = (month: number) => 200 + month * 112
const Y = (day: number) => 112 + day * 22.3

const motion: Motion = {
  id: "year-sheet",
  name: "Year Sheet",
  layer: "Motions",
  description: "Draw 365 small tides on one sheet, a line for each day. Then find the highest in red.",
  tags: ["charts", "data", "small multiples", "calendar", "chart", "dense", "table", "almanac", "print", "swiss"],
  duration: length,
  poster: 0.84,
  timing: { fps: 60, marks: { draw: "6f", find: 3.7 } },
  defaults: props("Saltby", "5.3 m / 22 Feb", "#f7f7f3", "#1d2a3a", "#d8402f"),
  samples: [
    [0.03, "Start in January"],
    [0.17, "Reach the summer"],
    [0.33, "Finish the year"],
    [0.47, "Let the lines recede"],
    [0.55, "Mark one day"],
    [0.84, "Read its height"],
  ],
  cues: [
    { at: 0.02, sound: "brush", length: 2.4, gain: 0.16 },
    { at: 0.465, sound: "tick", gain: 0.4 },
  ],
  draw(c, t, p) {
    const s = t * length,
      type = { font: "swiss", weight: 500 } as const
    ground(c, p.paper)
    set(c, p.title, 60, 87, 22, p.ink, { ...type, weight: 600, track: -0.3 })
    const found = step(s, 3.7, 4.3),
      [value, date = ""] = p.subtitle.split("/").map((v) => v.trim())
    const marked = date.match(/^(\d+) (\w{3})/),
      pick = marked ? [months.indexOf(marked[2]), +marked[1] - 1] : [1, 21]
    let n = 0
    c.lineJoin = "round"
    for (let m = 0; m < 12; m++) {
      set(c, months[m], X(m), 87, 20, p.ink, type)
      for (let d = 0; d < days[m]; d++, n++) {
        const grow = step(s * 150, n, n + 40)
        if (!grow) continue
        const size = range(n),
          mark = m === pick[0] && d === pick[1],
          y = Y(d) + 7
        c.beginPath()
        for (let i = 0; i <= 78; i += 2) c.lineTo(X(m) + i, y - size * 9.5 * grow * Math.cos(TAU * ((i / 78) * 1.93 + n * 0.068)))
        c.strokeStyle = mark && found ? p.accent : p.ink
        c.globalAlpha = mark ? 1 : mix(0.3 + 0.6 * size, 0.2 + 0.4 * size, found)
        c.lineWidth = mark ? mix(1.2, 2.4, found) : 1.15
        c.stroke()
        c.globalAlpha = 1
      }
    }
    for (let d = 0; d < 31; d++) if (d % 5 === 4 || !d) set(c, String(d + 1), 158, Y(d) + 13, 17, p.ink + "8c", { ...type, weight: 450, align: "right" })
    if (!found) return
    c.globalAlpha = found
    set(c, value, 60, Y(pick[1]) + 14, 20, p.accent, { ...type, weight: 600, track: -0.2 })
    set(c, date, 60, Y(pick[1]) + 38, 17, p.accent, { ...type, weight: 450 })
    c.globalAlpha = 1
  },
}
export default motion
