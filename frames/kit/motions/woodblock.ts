import { mix, type Motion } from "../shared/frame.ts"
import { artwork } from "../shared/artwork.ts"
import { at, baked, disc, ground, multiply, noise, pill, pixels, props, random, set, soft } from "../shared/studio.ts"

const length = 11
const seal = artwork({ glyphs: new URL("../assets/woodblock/high-tide.png", import.meta.url) })
const plank = baked(() =>
  pixels(0.5, (x, y) => {
    const v = noise(x / 210, y / 2.6) * 0.5 + noise(x / 90 + 3, y / 7 + noise(x / 300, y / 60) * 3) * 0.5,
      k = noise(x / 2, y / 2)
    return [255 - 17 * v - 8 * k, 255 - 17 * v - 8 * k, 255 - 15 * v - 7 * k]
  }),
)
const motion: Motion = {
  id: "woodblock",
  name: "Woodblock",
  layer: "Motions",
  description: "An 1830s Edo print: hand-wiped indigo at the edges, bare paper in the middle and one small boat crossing it.",
  tags: ["old print", "ukiyo-e", "japan", "edo", "print", "1833", "ink", "sea", "boat", "moon", "gradient", "quiet"],
  duration: length,
  poster: 0.6,
  fields: ["title", "paper", "ink", "accent"],
  prepare: seal.prepare,
  defaults: props("", "", "#efe5cf", "#1f4570", "#ad3328"),
  samples: [
    [0.03, "Wipe the indigo"],
    [0.22, "Send the boat out"],
    [0.4, "Lift the moon"],
    [0.6, "Cross the empty paper"],
    [0.8, "Follow the ripples"],
    [0.97, "Hold the print"],
  ],
  cues: [
    { at: 0.02, sound: "brush", pitch: -9, length: 1.6, gain: 0.2 },
    { at: 0.16, sound: "pluck", note: 62, gain: 0.3, room: 0.6 },
    { at: 0.42, sound: "pluck", note: 67, gain: 0.26, room: 0.6 },
    { at: 0.7, sound: "pluck", note: 57, gain: 0.3, room: 0.7 },
  ],
  draw(c, t, p) {
    const s = t * length,
      u = soft(t)
    ground(c, p.paper)
    let g = c.createLinearGradient(0, 0, 0, 250)
    g.addColorStop(0, p.ink)
    g.addColorStop(0.35, "#5c849b")
    g.addColorStop(0.75, "#c3cbb9")
    g.addColorStop(1, p.paper)
    c.fillStyle = g
    c.fillRect(0, 0, 1600, 250)
    disc(c, 1128, mix(384, 334, u), 37, "#fbf5e4")
    c.strokeStyle = "#c9bfa6"
    c.lineWidth = 1.2
    c.stroke()
    c.fillStyle = "#b9c0b6"
    c.beginPath()
    for (const [x, y] of [[0, 574], [60, 561], [120, 566], [196, 541], [258, 559], [360, 568], [470, 574]]) c.lineTo(x, y)
    c.fill()
    c.fillStyle = "#7c93978c"
    c.fillRect(0, 574, 1600, 1.4)
    g = c.createLinearGradient(0, 690, 0, 900)
    g.addColorStop(0, "#7fa5a200")
    g.addColorStop(1, p.ink + "d8")
    c.fillStyle = g
    c.fillRect(0, 690, 1600, 210)
    c.lineCap = "round"
    const r = random(6)
    for (let i = 0; i < 74; i++) {
      const q = r(),
        y = 592 + q * 250,
        w = 9 + 34 * q,
        x = ((r() * 1740 + s * (2 + 5 * q)) % 1740) - 70
      c.strokeStyle = q > 0.72 ? "#e9e2cd" : "#5d8490"
      c.globalAlpha = 0.28 + 0.5 * q
      c.lineWidth = 1 + q
      c.beginPath()
      c.moveTo(x, y)
      c.bezierCurveTo(x + w * 0.3, y - 2.4, x + w * 0.6, y + 2.4, x + w, y)
      c.stroke()
    }
    c.globalAlpha = 1
    at(c, 520 + s * 11, 640 + 1.4 * Math.sin(s * 1.3), 0.36, 0.02 * Math.sin(s * 1.3), () => {
      const shape = (d: string, color: string) => {
        c.fillStyle = color
        c.fill(new Path2D(d))
      }
      shape("M-104-14Q0 26 118-25 98 12 60 16H-66Q-92 8-104-14Z", "#2a2420")
      shape("M-60-20Q-12-60 36-20V-3L-60-1Z", "#a97c42")
      shape("M66-28Q70-50 80-46 84-20 78-8L68-10Z", "#2a2420")
      shape("M54-45Q76-68 97-42Z", "#d8c08a")
      c.strokeStyle = "#2a2420"
      c.lineWidth = 5
      c.beginPath()
      c.moveTo(74, -50)
      c.lineTo(128, 36 + 5 * Math.sin(s * 1.6))
      c.stroke()
    })
    if (p.title) set(c, p.title, 1486, 322, 27, p.ink, { font: "book", weight: 500, align: "right", track: 1 })
    else {
      pill(c, 1448, 280, 38, 94, 0, p.accent)
      if (seal.images.glyphs) c.drawImage(seal.images.glyphs, 1452, 288, 30, 78)
    }
    multiply(c, () => c.drawImage(plank(), 0, 0, 1600, 900))
  },
}
export default motion
