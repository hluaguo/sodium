import { clamp, mix, type Motion } from "../shared/frame.ts"
import { baked, blend, fbm, ground, hash, pixels, props, random, rgb, set, sheet, soft } from "../shared/studio.ts"

const length = 10
const fern = baked(() => {
  const [canvas, c] = sheet(),
    r = random(31)
  c.fillStyle = c.strokeStyle = "#fff"
  c.lineCap = "round"
  const leaflet = (x: number, y: number, a: number, length: number, width: number) => {
    const [dx, dy] = [Math.cos(a) * length, Math.sin(a) * length],
      [nx, ny] = [-Math.sin(a) * width, Math.cos(a) * width]
    c.globalAlpha = 0.72 + 0.28 * r()
    c.beginPath()
    c.moveTo(x + nx * 0.3, y + ny * 0.3)
    c.quadraticCurveTo(x + dx * 0.42 + nx, y + dy * 0.42 + ny, x + dx, y + dy)
    c.quadraticCurveTo(x + dx * 0.42 - nx, y + dy * 0.42 - ny, x - nx * 0.3, y - ny * 0.3)
    c.fill()
  }
  const frond = (x: number, y: number, heading: number, curl: number, size: number) => {
    const n = 27
    let a = heading
    for (let i = 0; i < n; i++) {
      const u = i / n,
        step = (size / n) * (1.25 - 0.5 * u)
      c.globalAlpha = 1
      c.lineWidth = mix(5, 0.8, u) * (size / 640)
      c.beginPath()
      c.moveTo(x, y)
      x += Math.cos(a) * step
      y += Math.sin(a) * step
      c.lineTo(x, y)
      c.stroke()
      a += (curl / n) * (0.4 + 1.2 * u)
      if (u < 0.17) continue
      const reach = size * 0.27 * Math.sin(Math.PI * clamp((u - 0.1) / 0.92) ** 0.62) ** 0.8
      for (const side of [-1, 1]) {
        let px = x,
          py = y,
          b = a + side * mix(1.3, 0.85, u)
        const m = Math.max(3, Math.round(reach / 7))
        for (let k = 0; k < m; k++) {
          const v = k / m,
            w = (reach / m) * 0.98
          c.globalAlpha = 0.9
          c.lineWidth = mix(1.8, 0.6, v)
          c.beginPath()
          c.moveTo(px, py)
          px += Math.cos(b) * w
          py += Math.sin(b) * w
          c.lineTo(px, py)
          c.stroke()
          b -= side * 0.03
          const l = Math.min(reach * 0.17, step * 0.62) * (1 - v) ** 0.6 + 1
          for (const s of [-1, 1]) leaflet(px, py, b + s * 0.95, l, l * 0.3)
        }
      }
    }
  }
  frond(640, 800, -1.42, 0.62, 700)
  frond(655, 806, -0.82, 0.5, 430)
  const [soft_, d] = sheet()
  d.filter = "blur(5px)"
  d.globalAlpha = 0.3
  d.drawImage(canvas, 3, 4)
  d.filter = "blur(.4px)"
  d.globalAlpha = 1
  d.drawImage(canvas, 0, 0)
  return soft_
})
const sheetTone = baked(() =>
  pixels(0.5, (x, y) => {
    const edge = Math.min(x - 46 - 14 * fbm(y / 60, 3), 1554 - x - 14 * fbm(y / 50, 8), y - 40 - 12 * fbm(x / 70, 1), 860 - y - 12 * fbm(x / 60, 6)),
      brush = 0.8 + 0.2 * fbm(x / 420, y / 24) + 0.1 * (fbm(x / 120, y / 120) - 0.5) + 0.05 * (hash(x, y) - 0.5)
    return [255, 255, 255, 255 * clamp(edge / 9) * brush]
  }),
)
const print = baked((level: number, paper: string, ink: string) => {
  const u = level / 40,
    raw = "#c9cf9a",
    mid = "#7d9aa0",
    tone = u < 0.45 ? blend(raw, mid, u / 0.45) : blend(mid, ink, (u - 0.45) / 0.55)
  const [canvas, c] = sheet()
  c.drawImage(sheetTone(), 0, 0, 1600, 900)
  c.globalCompositeOperation = "source-in"
  ground(c, tone)
  c.globalCompositeOperation = "destination-out"
  c.globalAlpha = 0.93 * soft(u * 1.6)
  c.drawImage(fern(), 0, 0)
  c.globalAlpha = 1
  c.globalCompositeOperation = "destination-over"
  ground(c, paper)
  return canvas
})
const motion: Motion = {
  id: "sun-print",
  name: "Sun Print",
  layer: "Motions",
  description: "A fern laid on treated paper, as Anna Atkins did it. Sunlight turns the sheet from green to Prussian blue and leaves the plant white.",
  tags: ["old print", "photographs", "cyanotype", "1850s", "botanical", "fern", "blue", "photogram", "nature", "science", "develop", "reveal", "organic"],
  duration: length,
  poster: 0.85,
  defaults: props("Lady fern, June", "", "#efece0", "#123c69", "#123c69"),
  fields: ["title", "paper", "ink"],
  samples: [
    [0.02, "Coat the paper"],
    [0.2, "Open it to the sun"],
    [0.4, "Watch the plant appear"],
    [0.6, "Rinse to blue"],
    [0.85, "Read the label"],
    [0.98, "Hang it to dry"],
  ],
  cues: [
    { at: 0.05, sound: "pad", note: 50, length: 7, gain: 0.2, room: 0.7 },
    { at: 0.5, sound: "sweep", pitch: -10, length: 2.4, gain: 0.12 },
    { at: 0.72, sound: "brush", length: 0.8, gain: 0.16 },
  ],
  draw(c, t, p) {
    const s = t * length,
      level = clamp((s - 0.8) / 5.6) * 40,
      i = Math.floor(level)
    c.drawImage(print(i, p.paper, p.ink), 0, 0)
    if (level - i > 0.01) {
      c.globalAlpha = level - i
      c.drawImage(print(i + 1, p.paper, p.ink), 0, 0)
      c.globalAlpha = 1
    }
    const n = clamp((s - 6.7) / 1.4)
    if (!n) return
    c.save()
    c.beginPath()
    c.rect(1090, 740, mix(0, 480, n), 100)
    c.clip()
    set(c, p.title, 1100, 800, 30, rgb(p.paper).every((v) => v > 100) ? p.paper : "#fff", { font: "hand" })
    c.restore()
  },
}
export default motion
