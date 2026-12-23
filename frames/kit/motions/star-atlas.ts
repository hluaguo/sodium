import { TAU, clamp, mix, type Motion } from "../shared/frame.ts"
import { alpha, baked, disc, ground, path, props, random, rule, set, sheet, step } from "../shared/studio.ts"

const length = 10
const stars = {
  Betelgeuse: [5.919, 7.41, 0.5], Rigel: [5.242, -8.2, 0.13], Bellatrix: [5.419, 6.35, 1.64], Saiph: [5.796, -9.67, 2.07],
  Mintaka: [5.533, -0.3, 2.23], Alnilam: [5.604, -1.2, 1.69], Alnitak: [5.679, -1.94, 1.74], Meissa: [5.585, 9.93, 3.4],
  Aldebaran: [4.599, 16.51, 0.85], Sirius: [6.752, -16.72, -1.46], Procyon: [7.655, 5.22, 0.34], Alhena: [6.629, 16.4, 1.93],
  Mirzam: [6.378, -17.96, 1.98], Cursa: [5.131, -5.09, 2.79], Arneb: [5.545, -17.82, 2.58], Tabit: [4.831, 6.96, 3.19], Hatysa: [5.591, -5.91, 2.77],
} as const
type Name = keyof typeof stars
const figure: Name[][] = [["Betelgeuse", "Meissa", "Bellatrix", "Betelgeuse"], ["Bellatrix", "Mintaka", "Rigel"], ["Betelgeuse", "Alnitak", "Saiph"], ["Mintaka", "Alnilam", "Alnitak"], ["Rigel", "Saiph"], ["Bellatrix", "Tabit"]]
const X = (hour: number) => 800 - (hour - 6.05) * 392
const Y = (degree: number) => 450 - (degree + 0.6) * 21.5
const spot = (magnitude: number) => Math.max(1, 10.4 - 2.15 * (magnitude + 1.46))
const plate = baked((ink: string, blue: string) => {
  const [canvas, c] = sheet(),
    r = random(77)
  for (let h = 4; h <= 8.2; h += 0.25) {
    c.globalAlpha = h % 1 ? 0.28 : 0.62
    rule(c, X(h), 0, X(h), 900, blue, 0.9)
    c.globalAlpha = 1
    if (h % 1 === 0) set(c, h + "h", X(h) + 7, 884, 17, blue, { font: "swiss", weight: 500 })
  }
  for (let d = -20; d <= 20; d += 5) {
    c.globalAlpha = d % 10 ? 0.28 : 0.62
    rule(c, 0, Y(d), 1600, Y(d), blue, 0.9)
    c.globalAlpha = 1
    if (d % 10 === 0) set(c, (d > 0 ? "+" : d < 0 ? "−" : "") + Math.abs(d) + "°", 12, Y(d) - 7, 17, blue, { font: "swiss", weight: 500 })
  }
  const milky = (i: number) => 330 + 0.62 * i
  for (let i = 0; i < 1650; i++) {
    let x = r() * 1600
    const y = r() * 900
    if (r() < 0.45) x = 1600 - milky(y) - 500 + (r() + r() + r() - 1.5) * 300
    disc(c, x, y, 0.7 + 2 * r() ** 7 + 0.5 * r(), ink)
  }
  for (const [ra, dec, w, h, a] of [[5.588, -5.39, 13, 9, 0.3], [5.683, -2.46, 6, 9, 0], [6.538, 4.94, 15, 14, 0], [5.779, 0.05, 6, 5, 0.6]]) {
    c.beginPath()
    c.ellipse(X(ra), Y(dec), w, h, a, 0, TAU)
    c.fillStyle = "#7db59a66"
    c.fill()
    c.strokeStyle = "#3f7c60"
    c.lineWidth = 1.2
    c.stroke()
  }
  return canvas
})
const motion: Motion = {
  id: "star-atlas",
  name: "Star Atlas",
  layer: "Motions",
  description: "A working observatory chart, black stars on white paper. The seventeen named stars are at their real coordinates, and Orion joins up on cue.",
  tags: ["old print", "charts", "astronomy", "stars", "orion", "constellation", "atlas", "1960s", "science", "map", "dense", "data", "chart", "lines"],
  duration: length,
  poster: 0.7,
  timing: { fps: 60, marks: { join: 2, name: 6 } },
  fields: ["title", "subtitle", "paper", "ink", "accent"],
  defaults: props("Orion", "5h 30m, 0°", "#fbfbf8", "#17181a", "#d23a56"),
  samples: [
    [0.03, "Find the field"],
    [0.2, "Start at the shoulder"],
    [0.36, "Cross the belt"],
    [0.52, "Close the figure"],
    [0.7, "Name it"],
    [0.95, "Hold the chart"],
  ],
  cues: figure.flat().map((_, i) => ({ at: 0.2 + i * 0.024, sound: "pluck" as const, note: [62, 65, 69, 72, 74, 77][i % 6], gain: 0.16, room: 0.7 })),
  draw(c, t, p) {
    const s = t * length,
      z = mix(1.025, 1, step(s, 0, 9))
    ground(c, p.paper)
    c.translate(800, 450)
    c.scale(z, z)
    c.translate(-800, -450)
    c.drawImage(plate(p.ink, "#5b8fb8"), 0, 0)
    c.lineJoin = c.lineCap = "round"
    let budget = clamp((s - 2) / 3.6) * figure.reduce((n, line) => n + line.length - 1, 0)
    for (const line of figure) {
      const points: [number, number][] = [[X(stars[line[0]][0]), Y(stars[line[0]][1])]]
      for (let i = 1; i < line.length && budget > 0; i++, budget--) {
        const [x, y] = points.at(-1)!,
          k = Math.min(1, budget)
        points.push([mix(x, X(stars[line[i]][0]), k), mix(y, Y(stars[line[i]][1]), k)])
      }
      if (points.length > 1) path(c, points, p.accent, 1.8)
    }
    for (const [name, [ra, dec, magnitude]] of Object.entries(stars)) {
      disc(c, X(ra), Y(dec), spot(magnitude) + 2, p.paper)
      disc(c, X(ra), Y(dec), spot(magnitude), p.ink)
      if (magnitude > 1.66 && magnitude !== 1.93) continue
      const left = name === "Betelgeuse",
        gap = spot(magnitude) + 9
      set(c, name, X(ra) + (left ? -gap : gap), Y(dec) + (name === "Bellatrix" ? -10 : 6), 17, p.ink, { font: "swiss", weight: 500, align: left ? "right" : "left" })
    }
    alpha(c, step(s, 6, 6.8), () => {
      set(c, p.title, 1220, 480, 30, p.accent, { font: "swiss", weight: 600, track: -0.6 })
      set(c, p.subtitle, 1220, 506, 18, p.accent, { font: "swiss", weight: 500 })
    })
  },
}
export default motion
