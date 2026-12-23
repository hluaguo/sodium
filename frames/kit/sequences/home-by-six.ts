import { artwork } from "../shared/artwork.ts"
import { mix, type FrameProps, type Motion } from "../shared/frame.ts"
import {
  alpha, at, baked, blend, clock, dimensions, disc, fitted, ground, pill, pointer, props, rgb, set, sheet, step, type Pen,
} from "../shared/studio.ts"

const photos = artwork({
  day: new URL("../assets/home-by-six/kettle.webp", import.meta.url),
  night: new URL("../assets/home-by-six/evening.webp", import.meta.url),
})
const marks = { press: 1.2, lift: 1.35, land: 2.25, fold: 3.45, depart: 4.15, arrive: 7.55, settle: 8.55, steam: 8.6 }
const center = { align: "center", weight: 540, track: -0.45 } as const

function contrast(base: string, dark: string) {
  const [r, g, b] = rgb(base).map((v) => ((v / 255 + 0.055) / 1.055) ** 2.4)
  return r * 0.2126 + g * 0.7152 + b * 0.0722 < 0.185 ? "#fffdf5" : dark
}

const shadow = baked((raised: boolean) => {
  const [canvas, c] = sheet(1600, 340)
  const layers = raised
    ? [[840, 165, 400, 52, 48, 0.3]]
    : [
        [875, 183, 505, 64, 44, 0.13],
        [807, 154, 395, 77, 16, 0.22],
        [800, 125, 374, 100, 4, 0.49],
      ]
  for (const [x, y, w, h, blur, opacity] of layers) {
    c.filter = "blur(" + blur + "px)"
    c.fillStyle = "rgba(21,14,7," + opacity + ")"
    c.beginPath()
    c.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
    c.fill()
  }
  return canvas
})

const vapor = baked(() => {
  const [canvas, c] = sheet(128, 128)
  const fog = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  fog.addColorStop(0, "#fff9eb")
  fog.addColorStop(0.42, "#fff9eb75")
  fog.addColorStop(1, "#fff9eb00")
  c.fillStyle = fog
  c.fillRect(0, 0, 128, 128)
  return canvas
})

function steam(c: Pen, seconds: number) {
  const puff = vapor()
  for (let i = 0; i < 112; i++) {
    const u = i / 112, age = seconds - u * 1.25
    if (age <= 0) break
    const bend = Math.sin(8 * u - 3.8 * age) + 0.27 * Math.sin(20 * u - 5 * age),
      x = 0.51 + 0.12 * u + (0.004 + 0.035 * u) * bend,
      y = -0.504 - 0.48 * u,
      r = (0.021 + 0.076 * u) * (1 + 0.31 * Math.cos(12 * u - 6 * age))
    alpha(c, 0.036 * step(u, -0.02, 0.06) * (1 - u) * step(age, 0, 0.23), () => {
      c.drawImage(puff, x - r, y - r, 2 * r, 2 * r)
      const drift = 0.075 * u * Math.sin(14 * u - 2 * age)
      c.drawImage(puff, x + drift - 0.56 * r, y - r, 1.12 * r, 2 * r)
    })
  }
}

function product(c: Pen, p: FrameProps, s: number, night: number, contact: number, lift: number, tilt: number) {
  const custom = p.images?.[0], image = custom ?? photos.images.day
  if (!image) return
  const [w, h] = dimensions(image)
  if (!w || !h) return
  const scale = 1 / Math.max(w, h), width = w * scale, height = h * scale
  c.translate(0, (height - 1) * 0.5 * (1 - step(s, 3.76, 4.2) + step(s, marks.arrive, marks.settle)))
  const raised = step(lift, 0, 0.045)
  for (const [soft, level] of [[false, 1 - raised], [true, raised]] as const)
    alpha(c, contact * level, () => c.drawImage(shadow(soft), -0.8 * width, lift - 0.224, 1.6 * width, 0.34))
  at(c, 0, -height / 2, 1, tilt, () => {
    const left = custom ? -width / 2 : -0.417, top = custom ? -height / 2 : -0.478
    if (custom || night < 1) c.drawImage(image, left, top, width, height)
    if (!custom) {
      alpha(c, night, () => c.drawImage(photos.images.night, left, top, width, height))
      if (s > marks.steam) {
        c.translate(0, 0.5)
        steam(c, s - marks.steam)
      }
    }
  })
}

function order(c: Pen, p: FrameProps, s: number) {
  if (s >= 4.05) return
  const press = step(s, 1.1, marks.press) - step(s, 1.25, 1.4),
    open = step(s, 1.52, 2.22),
    fold = step(s, marks.fold, 4.05),
    w = mix(166 - 12 * press, 842, open),
    h = mix(58 - 5 * press, 174, open),
    y = mix(735 + 3 * press, 450, open),
    paper = blend(p.paper, "#ffffff", 0.8),
    ink = contrast(paper, p.ink)
  c.save()
  c.translate(465, 506)
  c.scale(1 - step(fold, 0.36, 1), Math.cos(fold * Math.PI / 2))
  c.translate(-465, -506)
  pill(c, 800 - w / 2, y - h / 2, w, h, mix(29, 20, open), blend(p.ink, paper, step(s, 1.47, 1.74)))
  alpha(c, 1 - step(s, 1.36, 1.53), () => set(c, "Order now", 800, y + 8, 23 - press, contrast(p.ink, "#20221e"), center))
  alpha(c, step(s, 2, 2.28) * (1 - step(fold, 0, 0.55)), () => {
    const name = { weight: 570, track: -0.6 }
    set(c, p.title, 565, y + 9, fitted(c, p.title, 28, 326, name), ink, name)
    set(c, "$68", 970, y + 9, 26, ink, { align: "right", weight: 490 })
    set(c, "By 18:00", 1173, y + 9, 26, ink, { align: "right", weight: 490 })
  })
  c.restore()
  const reach = step(s, 0.52, 1.08), away = step(s, 1.31, 1.86)
  alpha(c, 1 - step(s, 1.36, 1.68), () => pointer(c, 823 + 305 * (1 - reach) + 162 * away, 744 + 185 * (1 - reach) + 204 * away, press, 1.26))
}

const routeX = (t: number) => 465 + 1360 * t - 140 * step(t, 0.14, 0.38) - 140 * step(t, 0.56, 0.8)
const routeY = (t: number) => 506 - 180 * step(t, 0.14, 0.38) + 207 * step(t, 0.56, 0.8)

function route(c: Pen, s: number, day: number, pan: number, night: number, p: FrameProps) {
  const start = step(s, 7.25, 8.32), end = step(s, 3.86, 4.98)
  if (start >= end) return
  const edge = mix(175, 1410, step(night, 0.48, 0.72)),
    ink = c.createLinearGradient(edge - 65, 0, edge + 65, 0)
  ink.addColorStop(0, contrast(p.accent, p.ink))
  ink.addColorStop(1, contrast(p.paper, p.ink))
  c.lineCap = "round"
  c.strokeStyle = ink
  c.lineWidth = 2.5
  function draw(a: number, b: number) {
    c.beginPath()
    for (let i = 0; i <= 180; i++) {
      const v = mix(a, b, i / 180)
      c.lineTo(routeX(v) - pan, routeY(v))
    }
    c.stroke()
  }
  alpha(c, 0.32, () => draw(start, end))
  if (day > start) draw(start, day)
  disc(c, routeX(day) - pan, routeY(day), 5 * step(s, 3.95, 4.22) * (1 - start), ink)
  disc(c, routeX(end) - pan, routeY(end), 6 * step(end, 0.75, 1) * (1 - step(day, 0.97, 1)), ink)
}

const motion: Motion = {
  id: "home-by-six",
  name: "Home by Six",
  layer: "Sequences",
  description: "A yellow kettle shrinks into an order row and travels a winding line as the day passes. Steam rises from the spout at six.",
  tags: ["photographs", "product", "order", "delivery", "kettle", "route", "clock", "dusk", "tracking", "shopping", "steam"],
  duration: 10,
  poster: 0.98,
  timing: { fps: 60, marks },
  media: ["Product"],
  prepare: photos.prepare,
  defaults: props("Enamel kettle", "Home at six.", "#eef0e6", "#20221e", "#1d2747"),
  samples: [
    [0.035, "Choose the kettle"],
    [0.178, "Lift into the order"],
    [0.275, "Read the delivery time"],
    [0.5, "Leave in the morning"],
    [0.59, "Follow the bends"],
    [0.98, "Put the kettle on"],
  ],
  cues: [
    { at: marks.press / 10, sound: "press", gain: 0.24 },
    { at: marks.land / 10, sound: "pluck", pitch: -6, gain: 0.2, pan: -0.33 },
    { at: marks.fold / 10, sound: "fold", gain: 0.12, length: 0.5 },
    { at: marks.settle / 10, sound: "bell", pitch: -9, gain: 0.15, room: 0.28 },
  ],
  draw(c, t, p) {
    const s = t * 10,
      flight = step(s, marks.lift, marks.land),
      arc = Math.sin(Math.PI * flight),
      day = step(s, marks.depart, marks.arrive),
      night = step(day, 0.52, 1),
      afternoon = blend(p.paper, "#f7c69d", step(day, 0, 0.52)),
      paper = blend(blend(afternoon, "#b69ca9", step(night, 0, 0.55)), p.accent, step(night, 0.33, 1)),
      ink = contrast(paper, p.ink),
      home = step(s, marks.arrive, marks.settle),
      pan = 220 * step(s, 3.91, 4.78) + 525 * home,
      size = 118 + 429 * (1 - flight) + 429 * home + 22 * step(s, 0, 1.35) * (1 - flight),
      offset = p.images?.[0] ? 0 : 30,
      x = routeX(day) + (335 - offset) * (1 - flight) - pan - offset * home,
      lift = 124 * arc + 56 * Math.sin(Math.PI * home),
      y = routeY(day) + 122 * (1 - flight) + 85 * home - lift - 19 * (step(s, 3.76, 4.2) - home),
      contact = (1 - step(arc, 0, 0.8)) * (1 - step(s, 3.5, 4.12) + step(s, 8.18, 8.55)),
      line = step(s, 8.4, 8.85)
    ground(c, paper)
    order(c, p, s)
    route(c, s, day, pan, night, p)
    if (day > 0 && day < 1) {
      const pad = c.createRadialGradient(x, y - 59, 63, x, y - 59, 74)
      pad.addColorStop(0, paper)
      pad.addColorStop(1, paper.replace(")", " / 0)"))
      disc(c, x, y - 59, 74, pad)
    }
    at(c, x, y, size, 0, () => product(c, p, s, night, contact, lift / size, -0.16 * arc + 0.05 * Math.sin(Math.PI * home)))
    alpha(c, step(s, 3.78, 4.16), () => {
      alpha(c, 1 - step(s, 8.1, 8.35), () => {
        const time = clock(540 + 10 * Math.floor(54 * day))
        for (let i = 0; i < time.length; i++) set(c, time[i], 800 + (i - 2) * 17 - Math.sign(i - 2) * 3, 740, 29, ink, center)
      })
      alpha(c, line, () => set(c, p.subtitle, 800, 750 - 10 * line, fitted(c, p.subtitle, 30, 1200, center), ink, center))
    })
  },
}
export default motion
