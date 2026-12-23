import { type Motion } from "../shared/frame.ts"
import { at, baked, ground, hash, measure, props, random, set, shade, sheet, spring } from "../shared/studio.ts"

const length = 8
type Point = [number, number]
const jag = (points: Point[], seed: number, amount: number): Path2D => {
  const r = random(seed),
    p = new Path2D()
  for (const [i, [x, y]] of points.entries()) {
    const [nx, ny] = points[(i + 1) % points.length],
      n = Math.max(1, Math.round(Math.hypot(nx - x, ny - y) / 70))
    for (let k = 0; k < n; k++) p.lineTo(x + ((nx - x) * k) / n + (r() - 0.5) * amount, y + ((ny - y) * k) / n + (r() - 0.5) * amount)
  }
  p.closePath()
  return p
}
const body: Point[] = [[120, 470], [170, 372], [300, 290], [520, 246], [760, 262], [960, 322], [1110, 392], [1230, 430], [1330, 330], [1452, 270], [1440, 390], [1392, 470], [1460, 560], [1476, 660], [1350, 610], [1244, 512], [1090, 560], [900, 640], [640, 688], [400, 676], [210, 610]]
const mouth: Point[] = [[100, 506], [300, 540], [452, 520], [476, 536], [300, 580], [120, 566]]
const fin: Point[] = [[620, 610], [800, 590], [880, 800], [760, 762]]
const letters = baked((text: string, ink: string) =>
  [...text].map((letter, i) => {
    const [canvas, c] = sheet(200, 200),
      size = 150,
      wide = measure(c, letter, size, { font: "condensed" })
    c.translate(100, 160)
    c.scale(1.15 + 0.5 * hash(i, 4), 0.9 + 0.24 * hash(i, 6))
    c.beginPath()
    set(c, letter, -wide / 2, 0, size, ink, { font: "condensed" })
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.globalCompositeOperation = "destination-out"
    const r = random(i + 40)
    for (let k = 0; k < 4; k++) {
      const x = 40 + r() * 120,
        y = r() > 0.5 ? 160 : 160 - size * 0.72 * (0.9 + 0.24 * hash(i, 6))
      c.beginPath()
      c.moveTo(x - 60, y - 5 + r() * 8)
      c.lineTo(x + 60, y - 4 + r() * 8)
      c.lineTo(x + 60, y + (y > 150 ? 20 : -20))
      c.lineTo(x - 60, y + (y > 150 ? 20 : -20))
      c.fill()
    }
    return [canvas, wide * (1.15 + 0.5 * hash(i, 4))] as const
  }),
)
const motion: Motion = {
  id: "cut-paper",
  name: "Cut Paper",
  layer: "Sequences",
  description: "A film title from 1959: a whale cut from black paper with blunt scissors, moved by hand at eight frames a second.",
  tags: ["posters", "1959", "film title", "cut-out", "paper", "collage", "mid-century", "stop motion", "loud", "whale", "jagged", "credits"],
  duration: length,
  poster: 0.7,
  timing: { fps: 60, marks: { swim: 0.3, title: 2.6 } },
  defaults: props("A WHALE OF A TIME", "Directed by Ines Halloran", "#17868a", "#131313", "#f1e6cf"),
  samples: [
    [0.02, "Lay the ground"],
    [0.12, "Slide in the whale"],
    [0.26, "Close the mouth"],
    [0.44, "Place the letters"],
    [0.7, "Credit the director"],
    [0.96, "Flick the tail"],
  ],
  cues: [
    { at: 0.03, sound: "bass", note: 33, length: 0.5, gain: 0.4 },
    { at: 0.1, sound: "bass", note: 36, length: 0.4, gain: 0.4 },
    { at: 0.17, sound: "bass", note: 40, length: 0.6, gain: 0.4 },
    ...Array.from({ length: 13 }, (_, i) => ({ at: 0.33 + i * 0.014, sound: "tick" as const, gain: 0.24, pitch: (i % 4) - 2 })),
  ],
  draw(c, t, p) {
    const s = Math.floor(t * length * 8) / 8,
      f = Math.floor(s * 8),
      boil = f % 3
    ground(c, p.paper)
    const band = jag([[-40, 640], [1640, 560], [1640, 960], [-40, 960]], 3 + boil, 12)
    shade(c, "#04202255", 5, 3, () => {
      c.fillStyle = "#0c5a66"
      c.fill(band)
    })
    const swim = 1 - spring(s / 1.5, 0.4)
    at(c, 800 + swim * 1700, 470 + Math.sin(s * 1.5) * 9, 1, Math.sin(s * 1.3) * 0.014 - swim * 0.1, () => {
      c.translate(-800, -470)
      shade(c, "#04202277", 7, 5, () => {
        c.fillStyle = p.ink
        c.fill(jag(body, 11 + boil, 13))
        c.fill(jag(fin, 5 + boil, 11))
      })
      const open = s < 1.8 ? 1 : 0.55
      c.save()
      c.translate(0, 538)
      c.scale(1, open)
      c.translate(0, -538)
      c.fillStyle = p.accent
      c.fill(jag(mouth, 21 + boil, 9))
      c.restore()
      c.fillStyle = p.accent
      c.fill(jag([[392, 402], [436, 396], [444, 432], [398, 438]], 2 + boil, 8))
      c.fillStyle = p.ink
      c.fill(jag([[412, 410], [430, 410], [430, 428], [412, 428]], 6 + boil, 4))
    })
    const art = letters(p.title, p.accent),
      gap = 5,
      total = [...art].reduce((n, [, w], i) => n + (p.title[i] === " " ? 34 : w + gap), 0),
      k = Math.min(1, 1440 / total)
    let x = 88
    for (const [i, [image, w]] of art.entries()) {
      if (p.title[i] === " ") {
        x += 34 * k
        continue
      }
      if (s >= 2.6 + i * 0.125) at(c, x + (w * k) / 2, 136 + (hash(i, 8) - 0.5) * 16, k, (hash(i, 3) - 0.5) * 0.12 + (hash(i, boil) - 0.5) * 0.015, () => c.drawImage(image, -100, -110))
      x += (w + gap) * k
    }
    if (s >= 5) set(c, p.subtitle, 1512, 852, 30, p.accent, { font: "geometric", weight: 500, align: "right" })
  },
}
export default motion
