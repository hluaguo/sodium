import { clamp, type Motion } from "../shared/frame.ts"
import { alpha, baked, contour, disc, fbm, ground, noise, path, pixels, props, random, rgb, rule, set, shade, sheet, step } from "../shared/studio.ts"

const length = 9
const cell = 5,
  cols = 321,
  rows = 181
const height = (x: number, y: number) => {
  const peak = (a: number, b: number, r: number) => Math.exp(-((x - a) ** 2 + (y - b) ** 2 * 1.3) / r ** 2)
  return 0.78 * fbm(x / 420 + 2, y / 420 + 9, 6) + 0.46 * peak(1060, 330, 300) + 0.32 * peak(520, 250, 230) + 0.2 * peak(1330, 700, 220) - 0.3 * peak(700, 640, 260)
}
const grid = baked(() => Float32Array.from({ length: cols * rows }, (_, i) => height((i % cols) * cell, Math.floor(i / cols) * cell)))
const route: [number, number][] = [[372, 742], [430, 700], [468, 640], [540, 612], [588, 548], [650, 520], [700, 468], [772, 452], [820, 408], [880, 412], [930, 376], [986, 372], [1024, 344], [1062, 330]]
const smooth = baked(() => {
  const out: [number, number][] = []
  for (let i = 0; i < route.length - 1; i++) {
    const [a, b, c, d] = [route[Math.max(0, i - 1)], route[i], route[i + 1], route[Math.min(route.length - 1, i + 2)]]
    for (let k = 0; k < 24; k++) {
      const t = k / 24
      out.push([0, 1].map((n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3)) as [number, number])
    }
  }
  return out
})
const survey = baked((paper: string, ink: string) => {
  const [canvas, c] = sheet(),
    field = grid(),
    base = rgb(paper)
  c.drawImage(
    pixels(0.5, (x, y) => {
      const h = height(x, y),
        shade = clamp(0.5 + (height(x + 5, y + 5) - height(x - 5, y - 5)) * 7),
        lake = h < 0.17,
        wood = h < 0.44 && noise(x / 74 + 4, y / 74) > 0.56
      const tint = lake ? [176, 214, 226] : wood ? [203, 224, 180] : base
      return tint.map((v) => v - (lake ? 0 : 20 * shade))
    }),
    0, 0, 1600, 900,
  )
  c.strokeStyle = "#b3734a"
  for (let i = 0; i < 46; i++) {
    const level = 0.19 + i * 0.02
    c.globalAlpha = i % 5 ? 0.55 : 0.95
    c.lineWidth = i % 5 ? 0.9 : 1.7
    contour(c, field, cols, cell, level)
  }
  c.globalAlpha = 1
  c.strokeStyle = "#4b93b4"
  c.lineWidth = 1.6
  contour(c, field, cols, cell, 0.17)
  c.globalAlpha = 0.28
  for (let i = 1; i < 11; i++) rule(c, i * 146, 0, i * 146, 900, "#4b93b4", 1)
  for (let i = 1; i < 7; i++) rule(c, 0, i * 146, 1600, i * 146, "#4b93b4", 1)
  c.globalAlpha = 1
  const r = random(15),
    type = { font: "geometric", weight: 500 } as const
  for (let i = 0; i < 34; i++) {
    const x = 60 + r() * 1480,
      y = 50 + r() * 800
    if (height(x, y) > 0.46 || height(x, y) < 0.2) continue
    c.save()
    c.translate(x, y)
    c.rotate(r() * 1.4)
    c.fillStyle = ink
    for (let k = 0; k < 1 + r() * 4; k++) c.fillRect(k * 12 + r() * 5, r() * 13, 6 + r() * 4, 5)
    c.restore()
  }
  for (const [x, y, name] of [[1062, 330, "1,184"], [520, 262, "968"], [1330, 706, "742"]] as const) {
    disc(c, x, y, 2.6, ink)
    set(c, name, x + 9, y + 5, 16, ink, type)
  }
  set(c, "Black Water", 640, 676, 19, "#2f7596", { ...type, track: 2 })
  set(c, "Ennick Moor", 1210, 520, 20, ink, { ...type, track: 5 })
  return canvas
})
const motion: Motion = {
  id: "hill-walk",
  name: "Hill Walk",
  layer: "Motions",
  description: "A folded survey map with every contour drawn. A red dotted path climbs across it to the summit and counts the height.",
  tags: ["charts", "map", "contour", "topographic", "1950s", "route", "hiking", "survey", "dense", "path", "elevation", "travel"],
  duration: length,
  poster: 0.72,
  timing: { fps: 60, marks: { leave: 0.8, summit: 7.4 } },
  defaults: props("Ennick Head", "1,184 m", "#f8f5e9", "#2b2a28", "#d92f45"),
  samples: [
    [0.04, "Unfold the map"],
    [0.18, "Leave the lake"],
    [0.4, "Cross the shoulder"],
    [0.6, "Count the lines"],
    [0.82, "Reach the summit"],
    [0.96, "Read the height"],
  ],
  cues: [
    { at: 0.01, sound: "paper", gain: 0.3 },
    ...Array.from({ length: 12 }, (_, i) => ({ at: 0.1 + i * 0.06, sound: "tick" as const, gain: 0.15, pitch: i * 0.7 })),
    { at: 0.825, sound: "bell", note: 76, gain: 0.2, room: 0.4 },
  ],
  draw(c, t, p) {
    const s = t * length,
      line = smooth(),
      u = clamp((s - 0.8) / 6.6),
      n = Math.max(1, Math.floor(u * (line.length - 1)))
    ground(c, p.paper)
    c.drawImage(survey(p.paper, p.ink), 0, 0)
    c.lineCap = "round"
    c.setLineDash([0.1, 8])
    path(c, line.slice(0, n + 1), "#ffffffd0", 8)
    path(c, line.slice(0, n + 1), p.accent, 5)
    c.setLineDash([])
    disc(c, ...line[0], 6, p.accent)
    disc(c, ...line[n], 9, "#fff")
    disc(c, ...line[n], 6, p.accent)
    alpha(c, step(s, 7.3, 7.9), () => {
      const type = { font: "geometric", weight: 600 } as const
      for (const [value, y, size] of [[p.title, 296, 24], [p.subtitle, 270, 18]] as const) {
        for (let i = 0; i < 4; i++) shade(c, "#fffdf6", 7, 0, () => set(c, value, 1078, y, size, p.accent, type))
      }
    })
  },
}
export default motion
