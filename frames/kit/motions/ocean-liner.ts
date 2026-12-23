import { clamp, mix, type Motion } from "../shared/frame.ts"
import { baked, blend, disc, fitted, ground, hash, pixels, props, rgb, set, soft, type Pen } from "../shared/studio.ts"

const length = 9
const spray = baked(() => pixels(0.6, (x, y) => [0, 0, 0, 40 * hash(Math.round(x * 2), Math.round(y * 2))]))
function facet(c: Pen, points: number[][], color: string | CanvasGradient) {
  c.fillStyle = color
  c.beginPath()
  for (const [x, y] of points) c.lineTo(x, y)
  c.fill()
}
const slope = (c: Pen, x: number, y: number, x2: number, y2: number, ...colors: string[]) => {
  const g = c.createLinearGradient(x, y, x2, y2)
  for (const [i, color] of colors.entries()) g.addColorStop(i / (colors.length - 1), color)
  return g
}
const motion: Motion = {
  id: "ocean-liner",
  name: "Ocean Liner",
  layer: "Motions",
  description: "A black bow fills the poster and leans over a line of birds. Airbrushed gradients and wide capitals, about 1932.",
  tags: ["posters", "art deco", "1932", "travel", "ship", "poster", "airbrush", "monumental", "loud", "luxury", "launch", "geometric"],
  duration: length,
  poster: 0.8,
  timing: { fps: 60, marks: { approach: 0.2, name: 5 } },
  defaults: props("Meridian", "Southampton to Buenos Aires in eleven days", "#e9d3a3", "#101820", "#b8322a"),
  samples: [
    [0.02, "See a shape in the haze"],
    [0.2, "Let it come closer"],
    [0.4, "Look up at the bow"],
    [0.6, "Scatter the birds"],
    [0.8, "Name the ship"],
    [0.98, "Hold the poster"],
  ],
  cues: [
    { at: 0.02, sound: "sub", note: 28, length: 8, gain: 0.3, room: 0.6 },
    { at: 0.34, sound: "brass", note: 34, length: 2.4, gain: 0.26, room: 0.7 },
    { at: 0.62, sound: "brass", note: 34, length: 1.6, gain: 0.2, room: 0.7 },
  ],
  draw(c, t, p) {
    const s = t * length,
      near = 1 - (1 - clamp(s / 6.4)) ** 2.4,
      k = mix(0.3, 1, near),
      sea = 742,
      deep = blend(p.ink, "#2f7f8c", 0.75)
    ground(c, slope(c, 0, 0, 0, sea, blend(p.paper, "#4e8f96", 0.86), blend(p.paper, "#9fbfae", 0.5), p.paper))
    c.save()
    c.translate(880, sea)
    c.scale(k, k)
    const haze = (color: string) => blend(p.paper, color, mix(0.5, 1, near)),
      sway = Math.sin(s * 0.8) * 3
    facet(c, [[-250, -640], [-190, -770], [290, -770], [330, -640]], haze("#e9e4d4"))
    facet(c, [[60, -640], [60, -770], [290, -770], [330, -640]], slope(c, 60, 0, 330, 0, haze("#b9b6a8"), haze("#7f8a87")))
    for (let i = 0; i < 8; i++) facet(c, [[-168 + i * 27, -722], [-152 + i * 27, -722], [-152 + i * 27, -700], [-168 + i * 27, -700]], haze(p.ink))
    for (const [x, w] of [[-120, 116], [70, 116]]) {
      facet(c, [[x, -770], [x + 8, -980], [x + w - 8, -980], [x + w, -770]], slope(c, x, 0, x + w, 0, haze(blend(p.accent, "#ffffff", 0.18)), haze(p.accent), haze(blend(p.accent, "#000000", 0.5))))
      facet(c, [[x + 7, -944], [x + 8, -980], [x + w - 8, -980], [x + w - 7, -944]], haze(p.ink))
    }
    facet(c, [[-455, -700 + sway], [-8, -640], [-8, 20], [-215, 20]], slope(c, -470, -400, 20, -300, haze("#5d6d73"), haze("#26323a"), haze(p.ink)))
    facet(c, [[-8, -640], [540, -700 + sway], [265, 20], [-8, 20]], slope(c, -8, -300, 420, -300, haze(p.ink), haze(p.ink), haze("#1d2a33")))
    facet(c, [[-455, -700 + sway], [-8, -640], [540, -700 + sway], [534, -682 + sway], [-8, -618], [-448, -682 + sway]], haze("#f4ecd6"))
    facet(c, [[-237, -52], [-8, -52], [-8, 20], [-215, 20]], slope(c, -240, 0, 0, 0, haze(blend(p.accent, "#ffffff", 0.2)), haze(p.accent)))
    facet(c, [[-8, -52], [292, -52], [265, 20], [-8, 20]], haze(blend(p.accent, "#000000", 0.42)))
    for (const [x, side] of [[-196, -1], [214, 1]]) {
      disc(c, x, -470, 15, haze("#0a0f14"))
      facet(c, [[x - 5, -470], [x + 5, -470], [x + 5 + side * 3, -395], [x - 5 + side * 3, -395]], haze("#0a0f14"))
      facet(c, [[x - 30, -410], [x + side * 3, -372], [x + 32, -410], [x + side * 3, -392]], haze("#0a0f14"))
    }
    c.restore()
    ground(c, "#0000")
    c.fillStyle = slope(c, 0, sea, 0, 900, deep, blend(p.ink, "#0f3a46", 0.6))
    c.fillRect(0, sea, 1600, 158)
    for (const side of [-1, 1]) {
      const w = side < 0 ? 520 : 600,
        x = 872
      c.fillStyle = slope(c, 0, sea - 40, 0, sea + 46, "#fffaf0", "#d8e6df")
      c.beginPath()
      c.moveTo(x, sea - 74 * near)
      c.bezierCurveTo(x + side * w * 0.2 * k, sea - 20, x + side * w * 0.5 * k, sea + 14, x + side * w * k, sea + 26 + Math.sin(s * 2.2) * 3)
      c.bezierCurveTo(x + side * w * 0.5 * k, sea + 32, x + side * w * 0.2 * k, sea + 26, x, sea + 22)
      c.fill()
    }
    for (let i = 0; i < 9; i++) {
      const u = (s - 1.2 - i * 0.09) * 0.16,
        x = 250 + i * 37 + u * 260 + hash(i, 2) * 30,
        y = 560 - i * 22 - u * 190 - hash(i, 5) * 30 + Math.sin(s * 1.4 + i) * 6,
        flap = Math.sin(s * 9 + i * 1.7) * 8,
        w = 11 + i * 1.6
      c.strokeStyle = "#fffdf4"
      c.lineWidth = 3.4
      c.globalAlpha = soft((s - 0.8) / 1.2)
      c.beginPath()
      c.moveTo(x - w, y - flap)
      c.quadraticCurveTo(x - w * 0.4, y - 5, x, y)
      c.quadraticCurveTo(x + w * 0.4, y - 5, x + w, y - flap)
      c.stroke()
    }
    c.globalAlpha = 1
    c.drawImage(spray(), 0, 0, 1600, 900)
    const name = p.title.toUpperCase(),
      u = soft((s - 5) / 1.1),
      light = rgb(p.paper).reduce((a, b) => a + b) > 380 ? p.paper : "#f4ecd6"
    c.globalAlpha = u
    const track = 24
    set(c, name, 60, 852, fitted(c, name, 78, 900, { font: "geometric", weight: 500, track }), light, { font: "geometric", weight: 500, track })
    set(c, p.subtitle, 1540, 850, 24, light, { font: "geometric", weight: 400, align: "right", track: 0.6 })
    c.globalAlpha = 1
  },
}
export default motion
