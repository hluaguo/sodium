import { TAU, type Motion } from "../shared/frame.ts"
import { alpha, baked, fbm, fitted, hash, measure, multiply, pixels, press, props, set, sheet, step } from "../shared/studio.ts"

const length = 10
const passage =
  "The sea hath two motions, and one of them is daily. This we call the tide, and it keepeth its time; so he that would put forth from any harbour must first enquire at what hour the water will be high. Now it is observed by all pilots, that the moon being in the south, the flood doth stand at the full some while after; and this delay is peculiar unto every port, and changeth not from one year to another. Therefore let the mariner set down in a little book the name of each haven, and against it the hour. So shall he neither strike upon the bar, nor lie idle at the quay, waiting upon that which is already gone. For the water stayeth for no man; yet it telleth every man when it shall return, if he will but read it."
const spread = baked(() =>
  pixels(1, (x, y) => {
    const n = fbm(x / 160, y / 160),
      f = hash(x, y) - 0.5,
      laid = Math.sin(y * 1.25) * 1.3 + (x % 74 < 1.4 ? -3 : 0),
      g = Math.abs(x - 800),
      fold = 34 * Math.exp(-g / 46) + (x > 800 ? 16 * Math.exp(-g / 170) : 7 * Math.exp(-g / 120)),
      fox = Math.max(0, fbm(x / 26 + 40, y / 26) - 0.67) * 60
    return [238 + 8 * n + 4 * f + laid - fold - fox * 0.5, 229 + 9 * n + 4 * f + laid - fold * 1.05 - fox, 207 + 12 * n + 4 * f + laid - fold * 1.2 - fox * 1.6]
  }),
)
const type = { font: "book", weight: 500 } as const
const text = baked((ink: string, title: string, subtitle: string) => {
  const [canvas, c] = sheet()
  set(c, "OF THE TIDES", 439, 122, 19, ink, { ...type, align: "center", track: 5 })
  const words = passage.slice(1).split(" ")
  let row = 0
  while (words.length) {
    const x = row < 4 ? 334 : 188,
      room = 690 - x,
      size = 27.4
    let count = 1
    while (count < words.length && measure(c, words.slice(0, count + 1).join(" "), size, type) <= room) count++
    const line = words.splice(0, count),
      bare = line.reduce((sum, word) => sum + measure(c, word, size, type), 0),
      gap = words.length ? (room - bare) / Math.max(1, line.length - 1) : 7
    let at = x
    for (const word of line) at += set(c, word, at, 194 + row * 34.6, size, ink, type) + gap
    row++
  }
  set(c, "A ij", 690, 828, 22, ink, { ...type, italic: true, align: "right" })
  const name = title.toUpperCase()
  set(c, name, 1168, 216, fitted(c, name, 74, 540, { ...type, track: 11 }), ink, { ...type, align: "center", track: 11 })
  const rest = subtitle.split(" ")
  const lines = [""]
  for (const word of rest) {
    if (measure(c, lines.at(-1) + word, 28, { ...type, italic: true }) > 440 - lines.length * 34) lines.push("")
    lines[lines.length - 1] += word + " "
  }
  for (const [i, line] of lines.entries()) set(c, line.trim(), 1168, 270 + i * 36, 28, ink, { ...type, italic: true, align: "center" })
  set(c, "PRINTED AT THE SIGN OF THE MOON", 1168, 748, 19, ink, { ...type, align: "center", track: 4.4 })
  set(c, "M CCCC XCIX", 1168, 784, 22, ink, { ...type, align: "center", track: 5 })
  c.translate(1168, 586)
  c.strokeStyle = c.fillStyle = ink
  const ring = (r: number) => {
    c.beginPath()
    c.arc(0, -22, r, 0, TAU)
  }
  c.lineWidth = 3
  c.strokeRect(-122, -122, 244, 244)
  c.lineWidth = 1.2
  c.strokeRect(-115, -115, 230, 230)
  c.beginPath()
  c.rect(-115, -115, 230, 230)
  c.clip()
  for (let i = 0; i < 48; i++) {
    const a = (i * TAU) / 48,
      from = i % 2 ? 72 : 66,
      to = i % 2 ? 94 : 180
    c.lineWidth = i % 2 ? 2 : 1.3
    c.beginPath()
    c.moveTo(Math.cos(a) * from, Math.sin(a) * from - 22)
    c.lineTo(Math.cos(a) * to, Math.sin(a) * to - 22)
    c.stroke()
  }
  c.globalCompositeOperation = "destination-out"
  c.beginPath()
  c.moveTo(-120, 60)
  for (let x = -120; x <= 120; x += 3) c.lineTo(x, 48 + 7 * Math.sin(x / 17))
  c.lineTo(120, 120)
  c.lineTo(-120, 120)
  c.fill()
  ring(60)
  c.fill()
  c.globalCompositeOperation = "source-over"
  c.lineWidth = 2.6
  ring(58)
  c.stroke()
  c.save()
  ring(58)
  c.clip()
  c.lineWidth = 1.7
  for (let i = 0; i < 15; i++) {
    c.beginPath()
    c.arc(-72 + i * 2.2, -22, 72 + i * 3.1, -1.1, 1.1)
    c.stroke()
  }
  c.restore()
  c.lineWidth = 2.4
  c.stroke(new Path2D("M-10-46Q-26-24-16-14H-6M-28 2Q-14 10 2 0M-36-38Q-28-45-18-38"))
  c.beginPath()
  c.arc(-27, -34, 3, 0, TAU)
  c.fill()
  for (let j = 0; j < 8; j++) {
    c.lineWidth = j ? 1.7 : 3.2
    c.beginPath()
    for (let x = -120; x <= 120; x += 3) c.lineTo(x, 48 + j * 9.4 + (7 - j * 0.4) * Math.sin(x / 17 + j * 0.9))
    c.stroke()
  }
  return press(canvas, 0.3, 4)
})
const initial = baked((red: string) => {
  const [canvas, c] = sheet()
  c.fillStyle = red
  c.fillRect(188, 172, 132, 132)
  c.globalCompositeOperation = "destination-out"
  c.lineWidth = 2
  c.strokeRect(194, 178, 120, 120)
  for (let i = 0; i < 4; i++)
    for (const side of [-1, 1]) {
      const x = 254 + side * (20 + i * 11),
        y = 206 + i * 24
      c.beginPath()
      c.moveTo(254 + side * 12, y + 18)
      c.bezierCurveTo(x, y + 20, x + side * 12, y, x - side * 4, y - 10)
      c.stroke()
      c.beginPath()
      c.arc(x - side * 4, y - 12, 3.8, 0, TAU)
      c.fill()
    }
  c.globalCompositeOperation = "source-over"
  c.fillRect(214, 192, 82, 17)
  c.fillRect(243, 192, 24, 94)
  c.globalCompositeOperation = "destination-out"
  set(c, passage[0], 254, 287, 146, "#000", { font: "book", weight: 600, align: "center" })
  c.globalCompositeOperation = "source-over"
  set(c, "¶", 166, 540, 28, red, { font: "book", weight: 500, align: "right" })
  return press(canvas, 0.34, 7)
})
const motion: Motion = {
  id: "printed-book",
  name: "Printed Book",
  layer: "Motions",
  description: "A page as a Venetian printer would set it in 1499. Black goes down first, and the red initial comes on a second pull of the press.",
  tags: ["old print", "book", "letterpress", "1499", "renaissance", "woodcut", "typography", "serif", "margins", "print", "text"],
  duration: length,
  poster: 0.72,
  fields: ["title", "subtitle", "ink", "accent"],
  timing: { fps: 60, marks: { black: 0.4, red: 3 } },
  defaults: props("High Tide", "or the daily motions of the Sea, with the hours of full water in every haven of the coast", "#eee5cf", "#1c1714", "#a92a1c"),
  samples: [
    [0.02, "Lay the dry sheet"],
    [0.12, "Pull the black"],
    [0.25, "Read the page"],
    [0.36, "Pull the red"],
    [0.72, "Lean closer"],
    [0.96, "Hold the spread"],
  ],
  cues: [
    { at: 0.01, sound: "paper", gain: 0.3 },
    { at: 0.05, sound: "press", pitch: -12, gain: 0.44 },
    { at: 0.3, sound: "press", pitch: -9, gain: 0.44 },
    { at: 0.33, sound: "paper", gain: 0.22 },
  ],
  draw(c, t, p) {
    const s = t * length,
      z = 1 + 0.035 * step(s, 0, 12)
    c.translate(800, 450)
    c.scale(z, z)
    c.translate(-800, -450)
    c.drawImage(spread(), 0, 0, 1600, 900)
    multiply(c, () => {
      alpha(c, step(s, 0.4, 0.9), () => c.drawImage(text(p.ink, p.title, p.subtitle), 0, 0))
      alpha(c, step(s, 3, 3.5), () => c.drawImage(initial(p.accent), 1.5, -1))
    })
  },
}
export default motion
