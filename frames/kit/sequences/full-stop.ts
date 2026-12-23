import { artwork } from "../shared/artwork.ts"
import { clamp, cover, mix, range, TAU, type Motion } from "../shared/frame.ts"
import { alpha, baked, clipped, disc, fitted, ground, measure, props, set, sheet, step, type Pen } from "../shared/studio.ts"

const duration = 8.6
const type = { font: "geometric", weight: 500 } as const
const photos = artwork({ stairs: new URL("../assets/full-stop/chalk.webp", import.meta.url) })
const marks = {
  first: 0.5, second: 1.05, third: 1.6, stop: 2.05, open: 2.6, frame: 2.9, picture: 3.6,
  tread1: 4.15, tread2: 4.7, tread3: 5.25, tread4: 5.8, tread5: 6.35, jump: 6.55, paper: 7.1, land: 7.55,
}

const stairs = [
  { x: 144, y: 755, at: marks.tread1 },
  { x: 440, y: 639, at: marks.tread2 },
  { x: 738, y: 524, at: marks.tread3 },
  { x: 1040, y: 406, at: marks.tread4 },
  { x: 1350, y: 287, at: marks.tread5 },
]
const across = stairs.map(({ at }, i) => ({ x: 200 + i * 300, y: 630, at }))
const radius = 40
const entry = 486

const sentence = baked((title: string) => {
  const [canvas, c] = sheet(1280, 140)
  const text = title.trim().replace(/\.+$/, "").split(/\s+/)
  const size = fitted(c, text.join(" ") + ".", 96, 1240, type)
  const gap = measure(c, " ", size, type)
  const width = measure(c, text.join(" ") + ".", size, type)
  const base = 450 + size * 0.3
  const middle = Math.floor(text.length / 2)
  let left = 800 - width / 2
  const words = text.map((word, i) => {
    c.clearRect(0, 0, canvas.width, canvas.height)
    const w = set(c, word, 0, 104, size, "#000", type)
    const pixels = c.getImageData(0, 0, Math.ceil(w + 1), 104)
    const ink = (col: number, row: number) => pixels.data[4 * (row * pixels.width + col) + 3] >= 128
    let x = w / 2, y = 104
    for (let row = 0; row < y; row++) {
      for (let col = 0; col < pixels.width; col++) {
        if (!ink(col, row)) continue
        const start = col
        while (col < pixels.width && ink(col, row)) col++
        const center = (start + col) / 2
        if (row < y || Math.abs(center - w / 2) < Math.abs(x - w / 2)) x = center
        y = row
      }
    }
    const at = i === 0 ? marks.first : i === text.length - 1 ? marks.third :
      i <= middle ? mix(marks.first, marks.second, i / middle) :
      mix(marks.second, marks.third, (i - middle) / (text.length - 1 - middle))
    const hit = { word, left, x: left + x, y: base + y - 104, at }
    left += w + gap
    return hit
  })
  return { words, size, base, stop: { x: 800 + width / 2 - 0.155 * size, y: base + 0.016 * size, at: marks.stop } }
})

type Hit = { x: number; y: number; at: number }
const dip = (age: number) => 7 * step(age, 0, 0.05) - 9 * step(age, 0.05, 0.16) + 2 * step(age, 0.16, 0.27)

function oval(c: Pen, color: string, x: number, y: number, radius: number, stretch: number, angle = 0) {
  c.fillStyle = color
  c.beginPath()
  c.ellipse(x, y, radius * stretch, radius / stretch, angle, 0, TAU)
  c.fill()
}

function flight(c: Pen, s: number, from: Hit, to: Hit, height: number, radius: number, color: string) {
  const u = range(s, from.at, to.at)
  const dx = to.x - from.x, dy = to.y - from.y
  const brake = to.at === marks.stop ? 0.8 : 0
  const vx = dx * (1 + brake * (1 - 2 * u))
  const vy = dy + 4 * height * (2 * u - 1)
  const stretch = 1 + 0.32 * Math.min(1, Math.hypot(vx, vy) / 570) * step(u, 0, 0.16)
  const x = mix(from.x, to.x, u + brake * u * (1 - u)), y = mix(from.y, to.y, u) - height * 4 * u * (1 - u)
  oval(c, color, x, y - radius * stretch, radius, stretch, Math.atan2(vy, vx))
}

function landing(c: Pen, hit: Hit, age: number, radius: number, color: string, sink = 0) {
  const squash = 1 - 0.36 * (step(age, 0, 0.035) - step(age, 0.035, 0.1))
  oval(c, color, hit.x, hit.y + sink - radius * squash, radius, 1 / squash)
}

function ball(c: Pen, x: number, y: number, r: number, squash: number, color: string, light: number) {
  c.save()
  c.translate(x, y - r * squash)
  c.scale(1 / squash, squash)
  disc(c, 0, 0, r, color)
  alpha(c, light, () => {
    const sun = c.createRadialGradient(-r * 0.45, -r * 0.55, 0, -r * 0.18, -r * 0.22, r * 1.25)
    sun.addColorStop(0, "#fff8da70")
    sun.addColorStop(0.4, "#fff4d918")
    sun.addColorStop(0.57, "#921b2600")
    sun.addColorStop(0.86, "#590e3280")
    sun.addColorStop(1, "#77466447")
    disc(c, 0, 0, r, sun)
  })
  c.restore()
}

function shadow(c: Pen, x: number, bottom: number, tread: Hit) {
  const height = tread.y - bottom
  alpha(c, 1 - step(height, 0, 68), () => {
    c.translate(x + 31 + height * 0.4, tread.y + 2)
    c.scale(1, 0.105)
    const shade = c.createRadialGradient(-23, 0, 0, 0, 0, 68 + height * 0.25)
    shade.addColorStop(0, "#1b213bce")
    shade.addColorStop(0.65, "#47638486")
    shade.addColorStop(1, "#59779600")
    disc(c, 0, 0, 96, shade)
  })
}

function climb(c: Pen, s: number, stop: Hit, r: number, color: string, path: Hit[], pan: number) {
  const index = path.filter(hit => hit.at <= s).length
  const first = path[0], hit = path[index - 1], next = path[index]
  if (!hit) {
    const drop = range(s, marks.picture, first.at)
    const size = mix(r, radius, step(s, marks.open, marks.picture))
    const x = mix(path === stairs ? entry : stop.x, first.x, step(s, marks.frame + 0.06, first.at - 0.14)) + pan
    const y = mix(stop.y - r + size, first.y, drop * drop)
    if (path === stairs) shadow(c, x, y, first)
    ball(c, x, y, size, 1, color, step(s, marks.frame, marks.picture))
    return
  }
  const age = s - hit.at, pause = next ? 0.1 : marks.jump - hit.at
  const squeeze = step(age, 0, 0.035) - step(age, 0.035, pause)
  const u = next ? range(s, hit.at + pause, next.at) : 0
  const x = mix(hit.x, next?.x ?? hit.x, u)
  const y = mix(hit.y, next?.y ?? hit.y, u) - 130 * 4 * u * (1 - u)
  if (path === stairs) shadow(c, x, y, u < 0.5 ? hit : next)
  ball(c, x, y, radius, 1 - 0.21 * squeeze, color, 1)
}

const motion: Motion = {
  id: "full-stop",
  name: "Full Stop",
  layer: "Sequences",
  description: "A full stop opens a photograph and bounces up five sunlit steps. One last leap dots the i in “again”.",
  tags: ["photographs", "type", "punctuation", "dot", "bounce", "aperture", "steps", "ball", "stairs", "minimal", "kinetic typography"],
  duration,
  poster: marks.tread3 / duration,
  timing: { fps: 60, marks, windows: { Photograph: ["open", "paper"] } },
  media: ["Photograph"],
  prepare: photos.prepare,
  defaults: props("One more step", "again", "#dfe9e1", "#14231c", "#ff5a36"),
  samples: [
    [0.09, "Hop to the next word"],
    [0.26, "Finish the sentence"],
    [marks.frame / duration, "Open the dot"],
    [marks.tread1 / duration, "Touch the first step"],
    [5.55 / duration, "Bounce up the stairs"],
    [0.95, "Dot the i"],
  ],
  cues: [
    ...[marks.first, marks.second, marks.third, marks.stop].map((at, i) => ({
      at: at / duration, sound: "marimba" as const, note: [60, 64, 67, 55][i], gain: 0.2, length: 0.23, pan: -0.3 + i * 0.2,
    })),
    ...stairs.map(({ at, x }, i) => ({
      at: at / duration, sound: "marimba" as const, note: [60, 64, 67, 69, 71][i], gain: 0.2, length: 0.23, pan: (x - 800) / 1200,
    })),
    { at: marks.land / duration, sound: "marimba", note: 72, gain: 0.22, length: 0.45 },
  ],
  draw(c, t, p) {
    const s = t * duration, m = marks
    const { words, size, base, stop } = sentence(p.title)
    const r = size * 0.075
    ground(c, p.paper)
    if (s < m.picture) {
      for (const { word, left, at } of words) {
        const age = s - at
        const rise = step(age, -0.22, 0)
        if (rise) clipped(c, 0, 0, 1600, base + size * 0.32, 0, () =>
          set(c, word, left, base + size * 1.2 * (1 - rise) + dip(age), size, p.ink, type))
      }
      if (s < m.open) {
        const i = words.filter(hit => hit.at <= s).length
        const hit = words[i - 1], next = words[i] ?? stop
        if (!hit) {
          flight(c, s, { x: Math.max(45, next.x - 180), y: 52, at: 0 }, next, (next.y - 52) / 4, 12, p.accent)
        } else if (s >= stop.at) {
          landing(c, stop, s - stop.at, r, p.accent)
        } else {
          const age = s - hit.at, pause = Math.min(0.1, (next.at - hit.at) / 4)
          const radius = mix(12, r, step(s, m.stop - 0.3, m.stop))
          const height = next === stop ? 83 : (i % 2 ? 144 : 108) * Math.min(1, (next.at - hit.at) / 0.55)
          if (age < pause) landing(c, hit, age * 0.1 / pause, radius, p.accent, dip(age))
          else flight(c, s, { ...hit, y: hit.y + dip(pause), at: hit.at + pause }, next, height, radius, p.accent)
        }
        return
      }
    }

    const custom = p.images?.[0]
    const path = custom ? across : stairs
    const image = custom ?? photos.images.stairs
    if (s < m.jump) {
      const x = stop.x, y = stop.y - r
      const outer = Math.hypot(Math.max(x, 1600 - x), Math.max(y, 900 - y))
      const framed = clamp(x - words[words.length - 1].left + size * 0.055, 30, 380) * step(s, m.open, m.frame)
      const aperture = mix(framed, outer, step(s, m.frame + 0.06, m.picture))
      const shift = (x - entry) * (1 - step(s, m.frame + 0.06, m.picture - 0.1))
      const pan = custom ? 0 : clamp(x - aperture - 1, 0, shift)
      if (s < m.picture) {
        disc(c, x, y, aperture + r * (1 - aperture / outer), p.accent)
        c.save()
        c.beginPath()
        c.arc(x, y, aperture, 0, TAU)
        c.clip()
      }
      if (image) cover(c, image, pan)
      if (s < m.picture) c.restore()
      climb(c, s, stop, r, p.accent, path, pan)
      return
    }

    const word = p.subtitle.trim().replace(/\.+$/, "")
    const i = word.indexOf("i")
    const label = i < 0 ? word : word.replace("i", "ı")
    const widthText = i < 0 ? label + "." : label
    const em = fitted(c, widthText, 164, 1220, type)
    const left = 800 - measure(c, widthText, em, type) / 2
    const bounds = c.measureText(word || ".")
    const baseline = 450 + (bounds.actualBoundingBoxAscent - bounds.actualBoundingBoxDescent) / 2
    const dot = em * (i < 0 ? 0.075 : 0.066)
    const target = {
      x: left + measure(c, i < 0 ? label : label.slice(0, i), em, type) + em * (i < 0 ? 0.155 : 0.1335),
      y: baseline + em * (i < 0 ? 0.016 : -0.577),
      at: m.land,
    }
    const rise = step(s, m.paper - 0.08, m.land - 0.07)
    const sink = dip(s - m.land) * 0.55
    clipped(c, 0, 0, 1600, baseline + em * 0.32, 0, () =>
      set(c, label, left, baseline + em * 1.2 * (1 - rise) + sink, em, p.ink, type))
    if (s >= m.land) {
      landing(c, target, s - m.land, dot, p.accent, sink)
      return
    }
    const top = path[path.length - 1]
    const u = range(s, m.jump, m.land)
    const x = mix(top.x, target.x, u + 0.8 * u * (1 - u))
    const y = mix(top.y, target.y, u) - 272 * 4 * u * (1 - u)
    const close = step(s, m.jump, m.paper)
    const ballSize = mix(radius, dot, close)
    if (s < m.paper) {
      c.save()
      c.beginPath()
      c.arc(x, y - ballSize, Math.hypot(top.x, 450 + Math.abs(450 - top.y + radius)) * (1 - close), 0, TAU)
      c.clip()
      if (image) cover(c, image)
      if (!custom) shadow(c, x, y, top)
      c.restore()
    }
    ball(c, x, y, ballSize, 1, p.accent, 1 - close)
  },
}

export default motion
