import { clamp, mix, type Motion } from "../shared/frame.ts"
import { ground, path, props, set, step } from "../shared/studio.ts"

const length = 8
type Point = [number, number]
const knots: Point[] = [
  [60, 640], [180, 646], [300, 640], [372, 622], [398, 560], [392, 500], [368, 452], [350, 408], [372, 388], [404, 404], [418, 452], [424, 498], [470, 508], [560, 512], [680, 516], [800, 514], [900, 502], [968, 478], [1004, 430], [1022, 372],
  [1046, 334], [1084, 318], [1120, 324], [1148, 346], [1196, 366], [1240, 384], [1256, 402], [1240, 420], [1198, 424], [1150, 422], [1112, 418], [1092, 402], [1076, 368], [1056, 344], [1034, 360], [1024, 410], [1030, 462], [1052, 474], [1066, 440], [1062, 392],
  [1070, 440], [1066, 500], [1044, 552], [1020, 590], [1016, 632], [1040, 642], [1032, 648], [990, 646], [982, 604], [970, 574], [900, 580], [760, 584], [600, 580], [520, 574], [490, 600], [486, 640], [510, 648], [478, 652], [452, 646], [450, 604], [440, 574],
  [450, 610], [470, 660], [620, 668], [860, 664], [1100, 660], [1300, 648], [1420, 640], [1540, 642],
]
const line: Point[] = []
for (let i = 0; i < knots.length - 1; i++) {
  const [a, b, d, e] = [knots[Math.max(0, i - 1)], knots[i], knots[i + 1], knots[Math.min(knots.length - 1, i + 2)]]
  for (let k = 0; k < 16; k++) {
    const u = k / 16
    line.push([0, 1].map((n) => 0.5 * (2 * b[n] + (d[n] - a[n]) * u + (2 * a[n] - 5 * b[n] + 4 * d[n] - e[n]) * u * u + (3 * b[n] - a[n] - 3 * d[n] + e[n]) * u ** 3)) as Point)
  }
}
const motion: Motion = {
  id: "one-line",
  name: "One Line",
  layer: "Motions",
  description: "A long dog drawn without lifting the pen. The line arrives from the left, becomes the dog and leaves again.",
  tags: ["drawing", "line art", "pen", "dog", "sketch", "minimal", "white", "small", "playful", "illustration", "quiet"],
  duration: length,
  poster: 0.85,
  timing: { fps: 60, marks: { start: 0.3, lift: 6 } },
  defaults: props("Biscuit, waiting", "", "#fffefa", "#26324d", "#26324d"),
  fields: ["title", "paper", "ink"],
  samples: [
    [0.06, "Put the pen down"],
    [0.24, "Lift the tail"],
    [0.4, "Run along the back"],
    [0.52, "Turn at the nose"],
    [0.85, "Leave the page"],
    [0.98, "Name the dog"],
  ],
  cues: [{ at: 0.04, sound: "brush", length: 5.6, gain: 0.16, pan: -0.6, endPan: 0.6, pitch: 4 }],
  draw(c, t, p) {
    const s = t * length,
      u = clamp((s - 0.3) / 5.7),
      n = Math.max(2, Math.floor(mix(0, line.length, u * (1.18 - 0.18 * u))))
    ground(c, p.paper)
    c.lineCap = c.lineJoin = "round"
    if (u) path(c, line.slice(0, n), p.ink, 3.4)
    c.globalAlpha = step(s, 6.2, 7)
    set(c, p.title, 800, 760, 25, p.ink, { font: "hand", align: "center" })
    c.globalAlpha = 1
  },
}
export default motion
