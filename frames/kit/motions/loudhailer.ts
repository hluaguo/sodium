import { clamp, piece } from "../shared/frame.ts"
import { at, baked, fitted, measure, multiply, path, props, set, sheet, soft, spring, step, stock, wrapped } from "../shared/studio.ts"

const length = 6
const from = 96,
  far = 1260
const stands = {
  wide: { apex: [318, 604], angle: -0.2, scale: [1, 1], wedge: [330, 0, 620], note: [46, 104, 620] },
  square: { apex: [470, 664], angle: -0.62, scale: [0.6, 0.6], wedge: [280, 0, 460], note: [780, 846, 420] },
  tall: { apex: [682, 672], angle: -1.4, scale: [0.51, 0.46], wedge: [196, 146, 560], note: [580, 856, 440] },
} as const
const shout = baked((text: string, ink: string) => {
  const [out, o] = sheet(),
    letters = [...text],
    k = (far / from) ** (1 / letters.length)
  for (const [i, letter] of letters.entries()) {
    const [glyph, g] = sheet(300, 300)
    const size = 300 / 0.72,
      wide = measure(g, letter, size, { font: "condensed" })
    g.scale(280 / wide, 1)
    set(g, letter, 10 * (wide / 280), 298, size, ink, { font: "condensed" })
    const a = from * k ** i,
      b = from * k ** (i + 1)
    for (let x = a; x < b; x++) {
      const u = (x - a) / (b - a)
      o.drawImage(glyph, u * 299, 0, 1, 300, x, 450 - x * 0.335, 1.6, x * 0.67)
    }
  }
  return out
})
const motion = piece({
  id: "loudhailer",
  name: "Loudhailer",
  layer: "Motions",
  description: "A word shouted out of a red cone, each letter larger than the last. Two inks and hard diagonals from 1924.",
  tags: ["posters", "constructivist", "1924", "poster", "red", "black", "diagonal", "loud", "big type", "announcement", "shout", "print"],
  duration: length,
  poster: 0.75,
  timing: { fps: 60, marks: { cone: 0.3, shout: 1 } },
  defaults: props("LOUDER", "New edition out today", "#e9e2d0", "#1b1a18", "#d1261c"),
  samples: [
    [0.02, "Strike the diagonals"],
    [0.1, "Throw the cone"],
    [0.22, "Say it quietly"],
    [0.32, "Say it again"],
    [0.75, "Fill the poster"],
    [0.97, "Hold"],
  ],
  cues: [
    { at: 0.05, sound: "brass", note: 38, length: 0.8, gain: 0.24 },
    ...Array.from({ length: 6 }, (_, i) => ({ at: 0.167 + i * 0.045, sound: "conga" as const, pitch: i * 2 - 4, gain: 0.3 + i * 0.06 })),
    { at: 0.44, sound: "brass", note: 50, length: 1.2, gain: 0.3 },
  ],
  draw(c, t, p) {
    const s = t * length,
      letters = [...p.title],
      span = p.span ?? 1600,
      { apex, angle, scale, wedge, note } = stands[span > 1200 ? "wide" : span > 700 ? "square" : "tall"],
      edge = 800 - span / 2 - 20,
      pace = Math.min(0.27, 1.62 / letters.length)
    c.drawImage(stock(p.paper, 10, 9), 0, 0, 1600, 900)
    multiply(c, () => {
      const drop = 1 - (1 - clamp(s / 0.35)) ** 3
      c.fillStyle = p.ink
      c.beginPath()
      c.moveTo(edge, 900 - wedge[0] * drop)
      c.lineTo(edge + 20 + wedge[2] * drop, 920 - wedge[1] * drop)
      if (wedge[1]) c.lineTo(edge + 20 + wedge[2], 920)
      c.lineTo(edge, 920)
      c.fill()
      at(c, apex[0], apex[1], 1, angle, () => {
        c.scale(scale[0], scale[1])
        const u = spring((s - 0.3) / 0.35, 0.7),
          kick = letters.reduce((n, _, i) => n + Math.exp(-(((s - 1.02 - i * pace) / 0.05) ** 2)), 0)
        c.fillStyle = p.accent
        c.beginPath()
        c.moveTo(0, 0)
        for (const side of [-1, 1]) c.lineTo(1700 * u, side * 731 * u * (1 + kick * 0.02))
        c.fill()
        for (const [i, r] of [30, 52, 74].entries()) {
          if (s < 0.5 + i * 0.1) continue
          c.strokeStyle = p.ink
          c.lineWidth = 9
          c.beginPath()
          c.arc(0, 0, r, Math.PI * 0.72, Math.PI * 1.28)
          c.stroke()
        }
      })
    })
    at(c, apex[0], apex[1], 1, angle, () => {
      c.scale(scale[0], scale[1])
      const k = (far / from) ** (1 / letters.length),
        art = shout(p.title, p.paper)
      for (const [i] of letters.entries()) {
        const u = clamp((s - 1 - i * pace) / 0.1)
        if (!u) break
        const a = from * k ** i,
          w = from * k ** (i + 1) - a,
          grow = 1 + 0.12 * (1 - soft(u))
        c.save()
        c.translate(a + w / 2, 0)
        c.scale(grow, grow)
        c.drawImage(art, a, 0, w, 900, -w / 2, -450, w, 900)
        c.restore()
      }
    })
    at(c, note[0], note[1], 1, 0, () => {
      const type = { font: "condensed", track: 1.5 } as const
      c.globalAlpha = step(s, 2.8, 3)
      const text = p.subtitle.toUpperCase(),
        rows = span > 1200 ? [text] : wrapped(c, text, 40, note[2], type),
        color = span > 700 ? p.ink : p.paper
      let wide = 0
      for (const [i, row] of rows.entries())
        wide = set(c, row, 0, (i - rows.length + 1) * 46, fitted(c, row, span > 1200 ? 54 : 40, note[2], type), color, type)
      path(c, [[0, 20], [wide * step(s, 2.9, 3.4), 20]], p.accent, 9)
    })
  },
})
export default motion
