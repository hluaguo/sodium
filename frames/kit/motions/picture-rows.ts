import { TAU, type Motion } from "../shared/frame.ts"
import { alpha, at, ground, path, props, rule, set, spring, step } from "../shared/studio.ts"

const length = 8
const rows = [["1906", 2], ["1916", 4], ["1926", 9], ["1936", 15]] as const
function bicycle(c: CanvasRenderingContext2D, ink: string, frame: string) {
  c.lineJoin = c.lineCap = "round"
  for (const x of [-17, 17]) {
    c.beginPath()
    c.arc(x, 8, 11, 0, TAU)
    c.strokeStyle = ink
    c.lineWidth = 3
    c.stroke()
  }
  path(c, [[-17, 8], [-8, -8], [10, -8], [1, 8], [-17, 8]], frame, 3)
  path(c, [[1, 8], [-9, -12]], frame, 3)
  path(c, [[17, 8], [10, -13], [15, -15]], frame, 3)
  rule(c, -14, -13, -5, -13, ink, 4)
}
const motion: Motion = {
  id: "picture-rows",
  name: "Picture Rows",
  layer: "Motions",
  description: "Count with pictures, not bars. Each bicycle stands for ten thousand, set out in the plain style of 1930s public statistics.",
  tags: ["charts", "isotype", "1936", "pictogram", "statistics", "data", "bicycle", "infographic", "geometric", "count", "chart"],
  duration: length,
  poster: 0.85,
  timing: { fps: 60, marks: { count: 0.6, last: 3.4 } },
  defaults: props("Bicycles in the city", "One symbol is 10,000 bicycles", "#f3efe4", "#20211f", "#c8402a"),
  samples: [
    [0.04, "Name the subject"],
    [0.13, "Count 1906"],
    [0.27, "Count 1916"],
    [0.42, "Count 1926"],
    [0.62, "Fill the last row"],
    [0.9, "Read the total"],
  ],
  cues: rows.flatMap(([, n], row) => Array.from({ length: n }, (_, i) => ({ at: (0.6 + row * 0.95 + i * 0.16) / length, sound: "tick" as const, gain: 0.22, pitch: row * 2 + (i % 5) }))),
  draw(c, t, p) {
    const s = t * length,
      type = { font: "geometric", weight: 500 } as const
    ground(c, p.paper)
    set(c, p.title, 260, 236, 34, p.ink, { ...type, track: -0.4 })
    set(c, p.subtitle, 260, 270, 19, p.ink + "a0", { ...type, weight: 400 })
    for (const [row, [year, n]] of rows.entries()) {
      const y = 372 + row * 96,
        start = 0.6 + row * 0.95
      alpha(c, step(s, start - 0.3, start), () => {
        set(c, year, 260, y + 9, 24, p.ink, type)
        rule(c, 260, y + 42, 1340, y + 42, p.ink + "30", 1.2)
      })
      for (let i = 0; i < n; i++) {
        const u = (s - start - i * 0.16) / 0.3
        if (u > 0) at(c, 392 + i * 54, y, spring(u) * 0.86, 0, () => bicycle(c, p.ink, row === 3 ? p.accent : p.ink))
      }
      alpha(c, step(s, start + n * 0.16 + 0.2, start + n * 0.16 + 0.5), () => set(c, n + "0,000", 1340, y + 9, 24, row === 3 ? p.accent : p.ink, { ...type, align: "right" }))
    }
  },
}
export default motion
