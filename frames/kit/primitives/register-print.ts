import { clamp, cover, mix, type Motion } from "../shared/frame.ts"
import { at, baked, fbm, multiply, props, rule, set, sheet, spring, stock, type Pen } from "../shared/studio.ts"

const length = 8
const size = 440
function pear(c: Pen) {
  const image = c.createImageData(size, size)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = (x - 214) / 128,
        v = (y - 236) / 150,
        wide = v < -0.1 ? mix(0.42, 1, clamp((v + 1.02) / 0.94) ** 1.5) : 1,
        q = u / wide,
        r = Math.sqrt(q * q + (v < 0 ? v * 0.98 : v) ** 2)
      let color = [255, 255, 255]
      const shadow = Math.exp(-(((x - 258) / 128) ** 2) - ((y - 378) / 16) ** 2)
      color = color.map((n, i) => n - shadow * [118, 112, 96][i])
      if (r < 1) {
        const z = Math.sqrt(1 - r * r),
          light = clamp(-q * 0.52 - v * 0.42 + z * 0.74),
          blush = clamp((q + 0.35) * 0.8) * clamp(0.9 - v * 0.2) * (0.7 + 0.6 * fbm(x / 34, y / 60)),
          shine = clamp(-q * 0.5 - v * 0.4 + z * 0.78) ** 26,
          speck = fbm(x / 3.2, y / 3.2, 2) > 0.62 ? 0.9 : 1
        color = [mix(206, 214, blush), mix(196, 92, blush), mix(52, 44, blush)].map((n) => n * (0.34 + 0.86 * light) * speck + 190 * shine)
      }
      if (Math.abs(x - 214 - (100 - y) * 0.26) < 4.5 && y > 46 && y < 106) color = [92, 62, 34]
      image.data.set([...color, 255], (y * size + x) * 4)
    }
  c.putImageData(image, 0, 0)
}
const plates = [["#00a4d8", 15], ["#e4247f", 75], ["#f7dc1c", 0], ["#22201f", 45]] as const
function separate(source: HTMLCanvasElement) {
  const data = source.getContext("2d")!.getImageData(0, 0, size, size).data,
    cell = 7.4
  return plates.map(([ink, degrees], plate) => {
    const [canvas, c] = sheet(size * 2, size * 2),
      a = (degrees * Math.PI) / 180,
      cos = Math.cos(a),
      sin = Math.sin(a)
    c.scale(2, 2)
    c.fillStyle = ink
    c.beginPath()
    for (let j = -90; j < 90; j++)
      for (let i = -90; i < 90; i++) {
        const x = size / 2 + (i * cos - j * sin) * cell,
          y = size / 2 + (i * sin + j * cos) * cell
        if (x < 0 || y < 0 || x >= size || y >= size) continue
        const k = (Math.floor(y) * size + Math.floor(x)) * 4,
          [r, g, b] = [data[k] / 255, data[k + 1] / 255, data[k + 2] / 255],
          black = 1 - Math.max(r, g, b),
          amount = plate === 3 ? clamp((black - 0.25) * 1.2) : clamp((1 - [r, g, b][plate] - black * 0.6) * 1.06),
          radius = cell * 0.72 * Math.sqrt(amount)
        if (radius < 0.9) continue
        c.moveTo(x + radius, y)
        c.arc(x, y, radius, 0, Math.PI * 2)
      }
    c.fill()
    return canvas
  })
}
const own = baked(() => {
  const [canvas, c] = sheet(size, size)
  pear(c)
  return separate(canvas)
})
const supplied = new WeakMap<object, HTMLCanvasElement[]>()
const motion: Motion = {
  id: "register-print",
  name: "Register Print",
  layer: "Primitives",
  description: "Four inks land one after another and slide into register. Supply a photo and it is separated into real halftone screens.",
  tags: ["posters", "photographs", "halftone", "offset", "cmyk", "print", "separation", "photo", "1970s", "press", "dots", "reveal", "registration"],
  duration: length,
  poster: 0.86,
  timing: { fps: 60, marks: { cyan: 0.5, magenta: 1.9, yellow: 3.3, black: 4.7 } },
  media: ["Photo"],
  fields: ["title", "subtitle", "paper", "ink"],
  defaults: props("Conference pear", "Proof 3", "#f4f1e8", "#3a3936", "#e4247f"),
  samples: [
    [0.08, "Pull the cyan"],
    [0.27, "Add magenta"],
    [0.45, "Add yellow"],
    [0.62, "Close with black"],
    [0.74, "Slide into register"],
    [0.95, "Pass the proof"],
  ],
  cues: [0.5, 1.9, 3.3, 4.7].flatMap((s) => [
    { at: s / length, sound: "press" as const, pitch: -10, gain: 0.42 },
    { at: (s + 0.5) / length, sound: "roll" as const, gain: 0.12, length: 0.4 },
  ]),
  draw(c, t, p) {
    const s = t * length
    let art = own()
    const photo = p.images?.[0]
    if (photo) {
      let made = supplied.get(photo)
      if (!made || photo instanceof HTMLVideoElement) {
        const [canvas, g] = sheet(size, size)
        g.scale(size / 900, size / 900)
        g.translate(-350, 0)
        cover(g, photo)
        made = separate(canvas)
        supplied.set(photo, made)
      }
      art = made
    }
    c.drawImage(stock(p.paper, 7, 6), 0, 0, 1600, 900)
    const x = 580,
      y = 212
    multiply(c, () => {
      for (const [i] of plates.entries()) {
        const start = 0.5 + i * 1.4,
          u = clamp((s - start) / 0.12)
        if (!u) break
        const slip = 1 - spring((s - start - 0.35) / 0.7, 0.8)
        c.globalAlpha = u
        c.drawImage(art[i], x + slip * [22, -18, 12, -9][i], y + slip * [-9, 14, 17, -12][i], size, size)
      }
      c.globalAlpha = 1
    })
    for (const [mx, my] of [[540, 172], [1060, 172], [540, 692], [1060, 692]] as const)
      at(c, mx, my, 1, 0, () => {
        rule(c, -13, 0, 13, 0, p.ink, 1)
        rule(c, 0, -13, 0, 13, p.ink, 1)
        c.beginPath()
        c.arc(0, 0, 7, 0, Math.PI * 2)
        c.stroke()
      })
    for (const [i, [ink]] of plates.entries()) {
      c.fillStyle = ink
      if (s > 0.5 + i * 1.4) c.fillRect(1108, 220 + i * 26, 18, 18)
      c.strokeStyle = p.ink + "50"
      c.lineWidth = 1
      c.strokeRect(1108, 220 + i * 26, 18, 18)
    }
    set(c, p.title, 580, 746, 19, p.ink, { font: "swiss", weight: 500 })
    set(c, p.subtitle, 1020, 746, 19, p.ink + "a0", { font: "swiss", weight: 500, align: "right" })
  },
}
export default motion
