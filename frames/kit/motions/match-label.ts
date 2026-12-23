import { type Motion } from "../shared/frame.ts"
import { baked, fitted, ground, hash, multiply, pixels, press, props, set, shade, sheet, soft, step } from "../shared/studio.ts"

const length = 7
const W = 330,
  H = 204
const fibre = baked(() => pixels(0.5, (x, y) => [255 - 22 * hash(x, y), 255 - 22 * hash(x, y), 252 - 24 * hash(x, y)]))
const label = baked((title: string, subtitle: string, ink: string, accent: string) => {
  const [flat, f] = sheet(W * 3, H * 3),
    [key, k] = sheet(W * 3, H * 3)
  for (const c of [f, k]) c.scale(3, 3)
  f.fillStyle = accent
  f.fillRect(12, 12, W - 24, H - 24)
  f.globalCompositeOperation = "destination-out"
  f.beginPath()
  f.arc(228, 88, 47, 0, 7)
  f.fill()
  k.fillStyle = k.strokeStyle = ink
  k.fill(new Path2D("M118 126C150 92 192 74 236 78 262 80 280 92 292 104 276 112 262 114 250 112 236 128 206 138 176 134L118 158 132 134 92 146Z"))
  k.globalCompositeOperation = "destination-out"
  k.beginPath()
  k.arc(262, 95, 3.4, 0, 7)
  k.fill()
  k.lineWidth = 2.4
  k.strokeStyle = "#000"
  for (let i = 0; i < 5; i++) k.stroke(new Path2D(`M${150 + i * 13} ${116 - i * 4}Q${176 + i * 12} ${120 - i * 2} ${188 + i * 11} ${130 - i * 3}`))
  k.globalCompositeOperation = "source-over"
  k.strokeStyle = ink
  k.lineWidth = 2
  k.stroke(new Path2D("M206 136L200 168M216 134L214 168M60 168H300"))
  const type = { font: "geometric", weight: 700 } as const
  set(k, title, 28, 52, fitted(k, title, 31, 128, type), ink, type)
  set(k, subtitle, 28, 72, fitted(k, subtitle, 13, 128, type), ink, { ...type, weight: 500 })
  set(k, "48", 28, 186, 15, ink, type)
  k.lineWidth = 3
  k.strokeRect(6, 6, W - 12, H - 12)
  return [press(flat, 0.34, 5), press(key, 0.3, 8)]
})
const motion: Motion = {
  id: "match-label",
  name: "Match Label",
  layer: "Motions",
  description: "Two inks, slightly out of line, on a matchbox from 1962. The tray slides out and one match is missing.",
  tags: ["old print", "1962", "matchbox", "label", "packaging", "eastern europe", "mid-century", "two colour", "bird", "small", "object"],
  duration: length,
  poster: 0.8,
  defaults: props("Zimorodek", "Safety matches", "#ecd9bd", "#203a4a", "#e2743c"),
  samples: [
    [0.04, "Set down the box"],
    [0.22, "Nudge the tray"],
    [0.4, "Slide it open"],
    [0.55, "Count the matches"],
    [0.8, "Leave it open"],
    [0.97, "Hold"],
  ],
  cues: [
    { at: 0.02, sound: "drop", pitch: 6, gain: 0.3 },
    { at: 0.26, sound: "brush", pitch: 4, length: 0.9, gain: 0.3 },
    { at: 0.42, sound: "tick", gain: 0.4 },
  ],
  draw(c, t, p) {
    const s = t * length,
      open = 118 * soft((s - 1.6) / 1.3) - 5 * step(s, 2.9, 3.1),
      x = 800 - W / 2 - open * 0.4,
      y = 450 - H / 2
    ground(c, "#aebfb9")
    shade(c, "#24302c66", 18, 9, () => {
      c.fillStyle = "#e3cfa8"
      c.fillRect(x + 8, y + 5, W - 16 + open, H - 10)
    })
    if (open > 1) {
      const left = x + W,
        edge = left + open - 8
      c.fillStyle = "#c4a97c"
      c.fillRect(left, y + 5, open - 8, H - 10)
      c.fillStyle = "#a88d62"
      c.fillRect(left, y + 14, open - 18, H - 28)
      c.save()
      c.beginPath()
      c.rect(left, y + 14, open - 18, H - 28)
      c.clip()
      for (let i = 0; i < 13; i++) {
        if (i === 8) continue
        const my = y + 22 + i * 13.4 + (hash(i, 2) - 0.5) * 3,
          end = edge - 18 - hash(i, 7) * 8
        shade(c, "#4a341877", 3, 1.6, () => {
          c.fillStyle = ["#e8cf9f", "#dfc08a", "#f0dab0"][i % 3]
          c.fillRect(left - 200, my - 3, end - left + 200, 6)
        })
        c.fillStyle = "#8f2f2a"
        c.beginPath()
        c.ellipse(end, my, 8, 4.8, 0, 0, 7)
        c.fill()
      }
      const lip = c.createLinearGradient(left, 0, left + 26, 0)
      lip.addColorStop(0, "#2c1f0f80")
      lip.addColorStop(1, "#2c1f0f00")
      c.fillStyle = lip
      c.fillRect(left, y, 26, H)
      c.restore()
    }
    shade(c, "#24302c55", 7, 3, () => {
      c.fillStyle = p.paper
      c.fillRect(x, y, W, H)
    })
    const [flat, key] = label(p.title, p.subtitle, p.ink, p.accent)
    multiply(c, () => {
      c.drawImage(flat, x + 2.4, y + 1.6, W, H)
      c.drawImage(key, x, y, W, H)
      c.drawImage(fibre(), 0, 0, W * 2, H * 2, x, y, W, H)
    })
  },
}
export default motion
