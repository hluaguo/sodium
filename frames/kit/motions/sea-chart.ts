import { TAU, clamp, mix, type Motion } from "../shared/frame.ts"
import { baked, contour, fbm, fitted, hash, noise, pixels, props, random, rgb, set, sheet, soft } from "../shared/studio.ts"

const length = 12
const cell = 5,
  cols = 321,
  rows = 181
function land(x: number, y: number) {
  const u = x / 1600,
    v = y / 900
  const west = 1.05 - u * 2.15 - 0.32 * Math.sin(v * 4.1 + 0.4),
    east = (u - 0.79) * 2.5 + 0.5 * Math.sin(v * 3.2 + 1.9) - 0.18
  return fbm(x / 330 + 3.1, y / 330 + 7.7, 6) * 1.25 - 0.62 + Math.max(west, east, -0.35)
}
const grid = baked(() => Float32Array.from({ length: cols * rows }, (_, i) => land((i % cols) * cell, Math.floor(i / cols) * cell)))
const towns = [["Saltby", 382, 192], ["Morrow", 330, 388], ["Ketch Haven", 352, 611], ["Aldmouth", 1378, 298], ["Fen Staith", 1352, 560], ["Oar", 1290, 742]] as const
const base = baked((paper: string, ink: string, wash: string) => {
  const field = grid(),
    sample = (x: number, y: number) => field[Math.min(rows - 1, Math.floor(y / cell)) * cols + Math.min(cols - 1, Math.floor(x / cell))]
  const [canvas, c] = sheet(),
    sheetColor = rgb(paper),
    coast = rgb(wash)
  c.drawImage(
    pixels(0.5, (x, y) => {
      const f = land(x, y),
        n = fbm(x / 90, y / 90),
        amount = f > 0 ? clamp(0.2 + 0.75 * Math.exp(-f * 9)) * (0.72 + 0.4 * n) : clamp(0.1 + 0.78 * Math.exp(f * 7)) * (0.7 + 0.5 * n),
        across = soft((x - 760 + 160 * (n - 0.5)) / 520),
        fine = 5 * (noise(x / 7, y / 7) - 0.5) + 4 * (hash(x, y) - 0.5) - 10 * Math.max(0, n - 0.6)
      const tint = f > 0 ? coast.map((v, i) => mix(v, [236, 196, 92][i], across)) : [122, 178, 170]
      return sheetColor.map((v, i) => v * mix(1, tint[i] / 255, amount) + fine)
    }),
    0, 0, 1600, 900,
  )
  c.strokeStyle = ink
  c.lineCap = "round"
  c.globalAlpha = 0.95
  c.lineWidth = 1.9
  contour(c, field, cols, cell, 0)
  for (let i = 1; i < 8; i++) {
    c.globalAlpha = 0.7 - 0.075 * i
    c.lineWidth = 0.85
    contour(c, field, cols, cell, -0.012 * i - 0.0032 * i * i)
  }
  c.globalAlpha = 0.75
  c.lineWidth = 0.9
  const r = random(8)
  for (let i = 0; i < 2600; i++) {
    const x = r() * 1600,
      y = r() * 900,
      f = sample(x, y),
      size = 5 + 8 * r()
    if (f < 0.03 || f > 0.5 || fbm(x / 70 + 9, y / 70) < 0.5) continue
    const gx = land(x + 3, y) - land(x - 3, y),
      gy = land(x, y + 3) - land(x, y - 3),
      m = Math.hypot(gx, gy) || 1
    c.beginPath()
    c.moveTo(x, y)
    c.quadraticCurveTo(x + (gx / m) * size * 0.5 + 1.5, y + (gy / m) * size * 0.5, x + (gx / m) * size, y + (gy / m) * size)
    c.stroke()
  }
  c.globalAlpha = 1
  for (const [name, x, y] of towns) {
    c.beginPath()
    c.arc(x, y, 4.4, 0, TAU)
    c.fillStyle = paper
    c.fill()
    c.lineWidth = 1.6
    c.stroke()
    set(c, name, x + (x < 800 ? -12 : 12), y + 7, 25, ink, { font: "fell", italic: true, align: x < 800 ? "right" : "left" })
  }
  return canvas
})
const currents = baked(() => {
  const r = random(21),
    lines: [number, number][][] = [],
    taken = new Map<string, number>()
  for (let q = 0; q < 900 && lines.length < 190; q++) {
    let x = 360 + r() * 900,
      y = r() * 900
    if (land(x, y) > -0.13) continue
    const line: [number, number][] = [[x, y]]
    for (let i = 0; i < 120; i++) {
      const a = 0.25 + 3.4 * fbm(x / 420 + 5, y / 420 + 2, 3),
        gx = land(x + 4, y) - land(x - 4, y),
        gy = land(x, y + 4) - land(x, y - 4),
        f = land(x, y),
        m = Math.hypot(gx, gy) || 1,
        near = clamp((f + 0.2) * 6)
      let u = Math.cos(a),
        v = Math.sin(a)
      const side = Math.sign(-u * gy + v * gx) || 1
      u = mix(u, (side * -gy) / m, near) - (gx / m) * near * 0.35
      v = mix(v, (side * gx) / m, near) - (gy / m) * near * 0.35
      x += u * 5
      y += v * 5
      if (f > -0.075) break
      const key = Math.floor(x / 13) + "_" + Math.floor(y / 13)
      if (taken.has(key) && taken.get(key) !== q) break
      taken.set(key, q)
      line.push([x, y])
    }
    if (line.length > 14) lines.push(line)
  }
  return lines
})
function rose(c: CanvasRenderingContext2D, paper: string, ink: string, wash: string) {
  c.save()
  c.translate(806, 596)
  c.strokeStyle = ink
  c.globalAlpha = 0.2
  c.lineWidth = 0.8
  for (let i = 0; i < 32; i++) {
    const a = (i * TAU) / 32
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(1800 * Math.cos(a), 1800 * Math.sin(a))
    c.stroke()
  }
  c.globalAlpha = 1
  c.fillStyle = paper
  for (const r of [64, 59, 33]) {
    c.beginPath()
    c.arc(0, 0, r, 0, TAU)
    if (r === 64) c.fill()
    c.lineWidth = 1.2
    c.stroke()
  }
  for (const [n, offset, tall, wide, color] of [[8, 0.5, 50, 8, "#7fb0a6"], [4, 0.5, 60, 11, "#e2b14a"], [4, 0, 86, 13, wash]] as const)
    for (let i = 0; i < n; i++) {
      c.save()
      c.rotate(((i + offset) * TAU) / n)
      for (const side of [1, -1]) {
        c.beginPath()
        c.moveTo(0, -tall)
        c.lineTo(side * wide, -wide)
        c.lineTo(0, 0)
        c.closePath()
        c.fillStyle = side > 0 ? ink : color
        c.fill()
      }
      c.lineWidth = 1
      c.stroke()
      c.restore()
    }
  c.restore()
}
const motion: Motion = {
  id: "sea-chart",
  name: "Sea Chart",
  layer: "Motions",
  description: "A hand-tinted coastal survey with every current engraved as a line. The water moves and the paper does not.",
  tags: ["old print", "charts", "map", "chart", "engraving", "1712", "nautical", "coast", "compass", "watercolour", "dense", "flow", "antique"],
  duration: length,
  poster: 0.5,
  defaults: props("High Tide", "with the Set of the Currents", "#f0e7d1", "#33231a", "#dd8478"),
  samples: [
    [0.02, "Open the chart"],
    [0.2, "Follow the current"],
    [0.4, "Round the headland"],
    [0.5, "Read the title"],
    [0.75, "Cross the rose"],
    [0.97, "Leave the harbour"],
  ],
  cues: [
    { at: 0, sound: "paper", gain: 0.3, length: 0.8 },
    { at: 0.05, sound: "sweep", pitch: -18, length: 6, gain: 0.14, pan: -0.5, endPan: 0.5 },
    { at: 0.5, sound: "sweep", pitch: -16, length: 5.5, gain: 0.14, pan: 0.5, endPan: -0.4 },
  ],
  draw(c, t, p) {
    const { paper, ink, accent } = p
    c.drawImage(base(paper, ink, accent), 0, 0)
    c.strokeStyle = ink
    c.lineWidth = 1.05
    c.lineCap = "round"
    c.globalAlpha = 0.62
    c.setLineDash([26, 9, 5, 9])
    for (const [i, line] of currents().entries()) {
      c.lineDashOffset = -t * length * 17 - i * 7
      c.beginPath()
      for (const point of line) c.lineTo(...point)
      c.stroke()
    }
    c.setLineDash([])
    c.globalAlpha = 1
    rose(c, paper, ink, accent)
    c.fillStyle = paper
    c.strokeStyle = ink
    c.beginPath()
    c.ellipse(806, 128, 236, 72, 0, 0, TAU)
    c.fill()
    c.lineWidth = 2
    c.stroke()
    c.lineWidth = 0.9
    c.beginPath()
    c.ellipse(806, 128, 228, 65, 0, 0, TAU)
    c.stroke()
    set(c, p.title, 806, 130, fitted(c, p.title, 46, 380, { font: "fell", track: 1 }), ink, { font: "fell", align: "center", track: 1 })
    set(c, p.subtitle, 806, 163, fitted(c, p.subtitle, 22, 330, { font: "fell", italic: true }), ink, { font: "fell", italic: true, align: "center" })
    c.fillStyle = ink
    c.lineWidth = 5
    c.strokeRect(18, 18, 1564, 864)
    c.lineWidth = 1.2
    c.strokeRect(28, 28, 1544, 844)
    c.strokeRect(42, 42, 1516, 816)
    for (let i = 0; i < 20; i += 2) {
      c.fillRect(42 + i * 75.8, 29, 75.8, 12)
      c.fillRect(42 + i * 75.8, 859, 75.8, 12)
    }
    for (let i = 0; i < 10; i += 2) {
      c.fillRect(29, 42 + i * 81.6, 12, 81.6)
      c.fillRect(1559, 42 + i * 81.6, 12, 81.6)
    }
  },
}
export default motion
