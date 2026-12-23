import { clamp, mix, type Motion } from "../shared/frame.ts"
import { alpha, baked, path, props, rule, set, soft, step, stock } from "../shared/studio.ts"

const length = 10
const stations = 17
const L = 170,
  R = 1090,
  water = 300,
  center = 610,
  foot = (R - L) / 41
type Point = [number, number]
function spline(knots: Point[]) {
  return (u: number) => {
    const i = Math.max(0, Math.min(knots.length - 2, knots.findIndex(([x]) => x > u) - 1 + (u >= knots.at(-1)![0] ? knots.length : 0))),
      [[x0, y0], [x1, y1]] = [knots[i], knots[i + 1]],
      slope = (k: number) => {
        const [a, b] = [knots[Math.max(0, k - 1)], knots[Math.min(knots.length - 1, k + 1)]]
        return (b[1] - a[1]) / (b[0] - a[0])
      },
      h = x1 - x0,
      t = clamp((u - x0) / h)
    return (2 * t ** 3 - 3 * t * t + 1) * y0 + (t ** 3 - 2 * t * t + t) * h * slope(i) + (3 * t * t - 2 * t ** 3) * y1 + (t ** 3 - t * t) * h * slope(i + 1)
  }
}
const sheer = spline([[0, 4.1], [0.2, 3.25], [0.45, 2.55], [0.68, 2.35], [0.86, 2.6], [1, 2.95]])
const keel = spline([[0, 4.1], [0.05, 2], [0.13, 0], [0.24, -2.3], [0.38, -4.5], [0.52, -5.7], [0.67, -6.2], [0.7, -6.1], [0.735, -3.6], [0.765, -1.4], [0.82, -0.25], [0.9, 0.75], [1, 1.75]])
const beam = spline([[0, 0.02], [0.1, 1.5], [0.24, 3.2], [0.4, 4.4], [0.54, 4.7], [0.7, 4.45], [0.86, 3.5], [1, 2.1]])
const breadth = (u: number, z: number) => {
  const low = keel(u),
    v = (z - low) / (sheer(u) - low),
    fin = clamp((-low - 1) / 4.6)
  if (v < 0) return 0
  const round = Math.sin((Math.PI / 2) * Math.min(1, v * 1.06)) ** 0.72,
    hollow = 0.07 * Math.min(1, v * 9) + 0.93 * soft((v - 0.1) / 0.72) ** 0.9
  return beam(u) * mix(round, hollow, fin)
}
const X = (u: number) => mix(L, R, u)
type Line = [points: Point[], color: 0 | 1 | 2, width: number]
const span = (n: number, f: (k: number) => Point | undefined) => Array.from({ length: n + 1 }, (_, i) => f(i / n)).filter((point) => point !== undefined)
const drawing = baked(() => {
  const out: Line[] = [],
    levels = [-5, -4, -3, -2, -1, 0, 1, 2]
  for (let i = 0; i < stations; i++) {
    const x = X(i / (stations - 1))
    out.push([[[x, water - 5 * foot], [x, water + 7 * foot]], 1, 0.7], [[[x, center], [x, center + 5.6 * foot]], 1, 0.7])
  }
  for (const z of levels) out.push([[[L, water - z * foot], [R, water - z * foot]], 1, z ? 0.6 : 1.3])
  const edge = (f: (u: number) => number) => span(160, (u) => [X(u), water - f(u) * foot])
  out.push([edge(sheer), 0, 2.2], [edge(keel), 0, 2.2])
  out.push([[[R, water - keel(1) * foot], [R, water - sheer(1) * foot]], 0, 2.2])
  out.push([edge((u) => sheer(u) + 0.34).slice(4, 156), 0, 0.9])
  for (const offset of [0.8, 1.6, 2.4, 3.2]) {
    out.push([
      span(180, (u) => {
        for (let z = keel(u); z <= sheer(u); z += 0.04) if (breadth(u, z) >= offset) return [X(u), water - z * foot]
      }),
      2,
      0.95,
    ])
  }
  out.push([[[L, center], [R, center]], 0, 1.3], [span(160, (u) => [X(u), center + beam(u) * foot]), 0, 2.2])
  out.push([[[R, center], [R, center + beam(1) * foot]], 0, 2.2])
  for (const z of [...levels].reverse()) out.push([span(200, (u) => (z >= keel(u) ? [X(u), center + breadth(u, z) * foot] : undefined)), 2, z ? 0.95 : 1.6])
  const cx = 1330,
    k = 34
  for (const z of levels) out.push([[[cx - 5.4 * k, 350 - z * k], [cx + 5.4 * k, 350 - z * k]], 1, z ? 0.6 : 1.3])
  out.push([[[cx, 350 - 4.6 * k], [cx, 350 + 6.6 * k]], 1, 0.9])
  for (let i = 1; i < stations; i++) {
    const u = i / (stations - 1),
      side = u < 0.52 ? 1 : -1
    out.push([span(60, (v) => [cx + side * k * breadth(u, mix(keel(u), sheer(u), v)), 350 - k * mix(keel(u), sheer(u), v)]), 0, 1.15])
  }
  return out
})
const motion: Motion = {
  id: "hull-lines",
  name: "Hull Lines",
  layer: "Motions",
  description: "The drawing a boat is built from: sections, profile and waterlines in fine ink on linen, struck one spline at a time.",
  tags: ["old print", "drafting", "1910", "blueprint", "boat", "technical drawing", "engineering", "lines", "plan", "ink", "precise", "design"],
  duration: length,
  poster: 0.94,
  timing: { fps: 60, marks: { draw: 0.3, sign: 8.2 } },
  defaults: props("Yawl Petrel", "Length 38 ft, beam 9 ft 4 in", "#ece8da", "#1d2024", "#b0463a"),
  samples: [
    [0.05, "Rule the stations"],
    [0.24, "Strike the sheer"],
    [0.42, "Lay the waterlines"],
    [0.6, "Draw the half breadth"],
    [0.78, "Raise the sections"],
    [0.95, "Sign the sheet"],
  ],
  cues: Array.from({ length: 14 }, (_, i) => ({ at: 0.04 + i * 0.054, sound: "brush" as const, gain: 0.12, length: 0.4, pitch: (i % 5) - 2, pan: i % 2 ? 0.3 : -0.3 })),
  draw(c, t, p) {
    const s = t * length
    c.drawImage(stock(p.paper, 7, 9), 0, 0, 1600, 900)
    c.lineJoin = c.lineCap = "round"
    const colors = [p.ink, "#5b86a8", p.accent],
      n = drawing().length
    for (const [i, [points, color, width]] of drawing().entries()) {
      const u = clamp((s - 0.3 - (i / n) * 6.9) / 0.9)
      if (!u) break
      const k = u * (points.length - 1),
        j = Math.floor(k),
        shown = points.slice(0, j + 1)
      if (j < points.length - 1) shown.push([mix(points[j][0], points[j + 1][0], k - j), mix(points[j][1], points[j + 1][1], k - j)])
      path(c, shown, colors[color], width)
    }
    alpha(c, step(s, 8, 8.8), () => {
      set(c, p.title, L, 830, 27, p.ink, { font: "book", weight: 500, italic: true })
      set(c, p.subtitle, 1514, 830, 21, p.ink, { font: "book", weight: 500, italic: true, align: "right" })
      rule(c, L, 798, 1514, 798, p.ink, 1)
    })
  },
}
export default motion
