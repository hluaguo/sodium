import { TAU, clamp, type Motion } from "../shared/frame.ts"
import { alpha, baked, disc, fbm, fitted, hash, multiply, pixels, press, props, random, rgb, set, sheet, soft, step } from "../shared/studio.ts"

const length = 10
const X = (i: number) => 398 + i * 115
const paper = baked((color: string) => {
  const base = rgb(color)
  return pixels(1, (x, y) => {
    const inside = x > 300 && x < 1300 && y > 236 && y < 650
    const edge =
      (Math.min(Math.abs(x - 300), Math.abs(x - 1300)) < 2.2 && y > 236 && y < 650) ||
      (Math.min(Math.abs(y - 236), Math.abs(y - 650)) < 2.2 && x > 300 && x < 1300)
    const k = (inside ? -5 : 0) + (edge ? -17 : 0) + 7 * (fbm(x / 130, y / 130, 3) - 0.4) + 4 * (hash(x, y) - 0.5)
    return base.map((v) => v + k)
  })
})
const engraving = baked((ink: string, caption: string, plate: string) => {
  const [canvas, c] = sheet()
  c.strokeStyle = c.fillStyle = ink
  const R = 33,
    y = 402
  const chord = (q: number) => Math.sqrt(Math.max(0, R * R - q * q))
  for (let i = 0; i < 8; i++) {
    const x = X(i),
      phase = i / 8,
      turn = Math.cos(phase * TAU)
    c.save()
    c.beginPath()
    c.arc(x, y, R, 0, TAU)
    c.clip()
    c.lineWidth = 0.85
    for (let q = -R; q <= R; q += 2.15) {
      const e = chord(q),
        [a, b] = phase < 0.5 ? [-e, turn * e] : [-turn * e, e]
      if (b - a < 0.5) continue
      c.beginPath()
      c.moveTo(x + a, y + q)
      c.lineTo(x + b, y + q)
      c.stroke()
    }
    c.globalAlpha = 0.75
    for (let q = -R * 2; q <= R * 2; q += 2.7) {
      c.beginPath()
      for (let v = -R; v <= R; v += 2) {
        const yy = q + v * 0.55,
          limit = turn * chord(yy)
        if (phase < 0.5 ? v < limit - 5 : v > -limit + 5) c.lineTo(x + v, y + yy)
        else {
          c.stroke()
          c.beginPath()
        }
      }
      c.stroke()
    }
    c.globalAlpha = 0.7
    const r = random(3)
    for (let j = 0; j < 120; j++) {
      const a = (r() * 2 - 1) * R,
        b = (r() * 2 - 1) * R
      if (Math.sin(a * 0.16 + 1) * Math.cos(b * 0.13) > 0.35) c.fillRect(x + a, y + b, 1.2, 1.2)
    }
    c.restore()
    c.lineWidth = 1.3
    c.beginPath()
    c.arc(x, y, R, 0, TAU)
    c.stroke()
  }
  c.lineWidth = 0.8
  c.beginPath()
  c.moveTo(352, 530)
  c.lineTo(1250, 530)
  c.stroke()
  for (let j = 0; j < 7; j++) {
    c.globalAlpha = 1 - j * 0.12
    c.lineWidth = j ? 0.75 : 1.5
    c.beginPath()
    for (let x = 352; x <= 1250; x += 2) {
      const u = (x - 398) / 115,
        height = 11 + 11 * Math.cos((u / 8) * TAU * 2)
      c.lineTo(x, 530 - height * Math.cos(u * TAU * 3.5) * (1 - j * 0.03) + j * 3.1)
    }
    c.stroke()
  }
  c.globalAlpha = 1
  const type = { font: "fell", italic: true } as const
  for (const [i, name] of ["New", "", "Quarter", "", "Full", "", "Quarter", ""].entries()) set(c, name, X(i), 470, 24, ink, { ...type, align: "center" })
  set(c, plate, 1272, 272, 23, ink, { ...type, align: "right" })
  set(c, caption, 800, 622, fitted(c, caption, 25, 900, type), ink, { ...type, align: "center" })
  return press(canvas, 0.12, 3)
})
const motion: Motion = {
  id: "copper-plate",
  name: "Copper Plate",
  layer: "Motions",
  description: "A fine-line engraving pressed into wide paper. One hand-laid wash of colour walks through the ages of the moon.",
  tags: ["old print", "engraving", "1761", "encyclopedia", "moon", "phases", "print", "hatching", "antique", "science", "steps"],
  duration: length,
  poster: 0.52,
  timing: { fps: 60, marks: { ink: 0.6, walk: 1.4, end_walk: 8.2 } },
  defaults: props("The Moon’s Ages, with the Height of the Tide at each.", "Pl. IV.", "#f0eadc", "#29221c", "#e3b04e"),
  samples: [
    [0.05, "See the plate"],
    [0.16, "Colour the new moon"],
    [0.34, "Step to the quarter"],
    [0.52, "Reach the full moon"],
    [0.72, "Wane"],
    [0.93, "Close the month"],
  ],
  cues: Array.from({ length: 8 }, (_, i) => ({ at: 0.1 + i * 0.091, sound: "pluck" as const, note: 57 + [0, 3, 5, 7, 12, 7, 5, 3][i], gain: 0.22, room: 0.5 })),
  draw(c, t, p) {
    const s = t * length,
      walk = clamp((s - 1.4) / 6.8) * 7.999,
      i = Math.floor(walk),
      x = X(i + (i < 7 ? soft((walk - i - 0.6) / 0.4) : 0))
    c.drawImage(paper(p.paper), 0, 0)
    multiply(c, () => {
      c.drawImage(engraving(p.ink, p.title, p.subtitle), 0, 0)
      alpha(c, 0.55 * step(s, 0.6, 1.2), () => disc(c, x + 1, 403, 32.5, p.accent))
    })
  },
}
export default motion
