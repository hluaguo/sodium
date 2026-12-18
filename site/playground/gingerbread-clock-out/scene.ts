import {
  type C,
  type Surface,
  type Sprite,
  PI,
  TAU,
  step,
  sin,
  cos,
  max,
  rand,
  exp,
  canvas,
  cast,
  put,
  sprite,
  oval,
  star,
  line,
  mix,
  W,
  H,
} from "./draw.ts"
import { makeActor, type Pose } from "./actor.ts"
import { background } from "./table.ts"
import { notification } from "./icing.ts"
import { type Chase, bites, mouth, center } from "./motion.ts"

const rng = rand(4172)
const bits = Array.from({ length: 56 }, (_, i) => ({
  a: rng() * TAU,
  j: rng() * 0.13,
  v: 0.14 + rng() * 0.89,
  w: rng() * 3 + 1,
  k: 2 * (rng() - 0.5),
  s: 8 + 25 * rng(),
  i,
}))
const palette = ["#ffc577", "#ba5f28", "#e99941", "#fff3be", "#fb9c28"]
const bright = ["#f3a02a", "#ffda70", "#fffde6", "#89dbad", "#18b47c"]
function burst(c: C, age: number, x: number, y: number, force: number, party = false) {
  if (age < 0 || age > 1.17) return
  c.save()
  for (const { a, j, v, w, k, s, i } of bits) {
    if (!party && i > 25) break
    const t = age - j * 0.54
    if (t < 0) continue
    const u = (1 - exp(-1.95 * t)) * 0.52
    const dx = u * cos(a) * v * force * 1.6,
      dy = sin(a) * u * v * force - (party ? 154 : 70) * t + 304 * t * t
    const col = party ? bright[i % 5] : palette[i % 5]
    const z = party ? w * 1.2 : w
    c.save()
    c.translate(x + dx, y + dy)
    c.rotate(k * s * t)
    c.globalAlpha = 1 - step(t, 0.47, 0.78 + v * 0.26)
    if (party && i % 4 === 1) star(c, 0, 0, z * 2, col)
    else {
      c.scale(0.85 + 0.15 * cos(t * 22), 1)
      c.fillStyle = "#580f0656"
      c.fillRect(-z * 0.4, -z * 0.72 + 2, z, z * 1.6)
      c.fillStyle = col
      c.fillRect(-z * 0.5, -z * 0.72, z, z * 1.6)
      c.fillStyle = "#fffede93"
      c.fillRect(-z * 0.5, -z * 0.73, z, 0.8)
    }
    c.restore()
  }
  c.restore()
}
function nibble(d: Surface, full: Sprite, b: number) {
  const q = b === 1 ? 223 : 102
  return sprite(d, 0, -48, 362, 96, (c) => {
    put(c, full)
    c.globalCompositeOperation = "destination-out"
    c.fillStyle = "#000"
    c.fillRect(q, -48, 365 - q, 98)
    for (const [x, y, r] of [
      [5, -45, 13],
      [8, -20, 21],
      [-2, 3, 15],
      [4, 28, 19],
      [-2, 48, 12],
    ])
      oval(c, q + x, y, r, r, "#000")
  })
}
function message(c: C, cards: Sprite[], p: Pose, t: number, quiet: boolean) {
  if (t < 0.45 || t >= (quiet ? 1.65 : bites[2])) return
  const enter = quiet ? 1 : step(t, 0.45, 0.686)
  const scale = quiet ? 1 : 1 + 0.056 * exp(-max(t - 0.686, 0) * 12) * sin(max(t - 0.686, 0) * 34)
  const lift = quiet ? 0 : step(t, 1.57, 2.01)
  const eat1 = step(t, 2.055, 2.335),
    eat2 = step(t, 2.405, 2.703)
  const size = mix(scale, 0.57, lift) + 0.07 * (eat1 + eat2)
  const aim = mouth(p)
  const length = 315 - 134 * eat1 - 131 * eat2
  const rotate = -0.28 * lift + 0.13 * eat1 - 0.07 * eat2
  const x = mix(216 - 181 * size, aim.x - length * size * cos(rotate), lift),
    y = mix(494 + 145 * (1 - enter), aim.y + 9 - length * size * sin(rotate), lift)
  c.save()
  c.translate(x, y)
  c.rotate(rotate)
  c.scale(size, size)
  cast(c, 12, 1, 7, "#430511a3")
  put(c, cards[Number(t >= bites[0]) + Number(t >= bites[1])])
  c.restore()
}
function startled(c: C, p: Pose, r: number) {
  if (r < 0.47 || r > 1.47) return
  const k = step(r, 0.47, 0.671) - step(r, 1.21, 1.44)
  c.save()
  c.translate(p.x + 70, p.y - 53)
  c.rotate(-0.12)
  c.scale(k, k)
  for (let i = 0; i < 3; i++) {
    c.rotate(0.4)
    line(c, 0, -21, 0, i === 1 ? -53 : -42, 5.6, "#ffdf7c")
  }
  c.restore()
}
function browserCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  return canvas
}

export function studio(
  context: CanvasRenderingContext2D,
  scale: number,
  canvasFactory = browserCanvas,
  path: Surface["path"] = (data) => new Path2D(data),
  cover = false,
) {
  const d = { scale, canvas: canvasFactory, path }
  const c = Object.assign(context, { makePath: path })
  c.setTransform(c.canvas.width / W, 0, 0, c.canvas.height / H, 0, 0)
  const bg = background(d, cover)
  const actor = makeActor(d)
  const sheet = canvas(W, H, d)
  const card = notification(d)
  const cards = [card, nibble(d, card, 1), nibble(d, card, 2)]
  return (m: Chase, t: number) => {
    put(c, bg)
    let p = m.pose(t)
    const u = t - m.launch,
      r = t - m.caught
    if (cover) {
      p = {
        ...p,
        x: 216,
        y: 261,
        s: 1.1,
        tilt: 0.076,
        angle: -0.145,
        dx: 2,
        dy: 2,
        mode: "run",
        run: 1,
        stride: 0.935,
        ears: -0.31,
        blink: 0,
      }
    }
    if (!m.quiet) {
      for (let i = 0; i < 15; i++) {
        const j = bits[i]
        const x = (cos(j.a) * 0.5 + 0.5) * 410 + 11 + sin(t * 2 + i) * 4,
          y = (j.v * 731 + t * 14) % H
        if (x > 84 && x < 350 && y < 144) continue
        const q = (sin(j.s * 0.22 * t + j.a) + 1) * 0.5
        if (i % 4 === 1) star(c, x, y, 2 + 3 * q, "#fffdd1", t * 0.19)
        else oval(c, x, y, 1.2 * q + 0.3, 1.2 * q + 0.3, "#ffeed6be")
      }
    }
    sheet.clearRect(0, 0, W, H)
    actor(sheet, p)
    c.save()
    cast(c, 12 + p.run * 7, 6, 9 + p.run * 14, "#41020bb1")
    c.drawImage(sheet.canvas, 0, 0, W, H)
    c.restore()
    if (cover) {
      for (const k of [1, -1]) {
        c.save()
        c.translate(p.x + k * 132, 417)
        c.rotate(k * 0.26)
        for (let i = 0; i < 3; i++) line(c, -k * 4, 17 * i, k * (32 - 8 * i), 17 * i, 4 - i * 0.55, "#ffebae")
        c.restore()
      }
      burst(c, 0.36, 120, 428, 181)
      return
    }
    if (!m.quiet) {
      if (m.slips > 0) {
        const left = m.slips % 2 === 1
        burst(c, u, m.slips === 1 ? 250 : left ? 296 : 117, m.slips === 1 ? 453 : left ? 435 : 370, 200)
        if (u > 0 && u < 0.38) {
          c.save()
          c.globalAlpha = sin((PI * u) / 0.38)
          c.translate(p.x, p.y + 90)
          c.rotate(p.angle)
          c.scale(left ? 1 : -1, 1)
          for (let i = 0; i < 3; i++)
            line(c, 145 * p.s, (i - 1) * 14, 145 * p.s + [43, 72, 31][i], (i - 1) * 14 + 3, 4.4 - i * 0.5, "#ffe9ad")
          c.restore()
        }
      }
      if (r >= 0 && r < 0.46) {
        const a = center(p)
        c.save()
        c.globalAlpha = 1 - step(r, 0.09, 0.38)
        for (let k = 0; k < 8; k++) {
          const ang = (TAU * k) / 8
          star(c, a.x + cos(ang) * (93 + r * 100), a.y + sin(ang) * (42 + r * 80), 7, "#fff3b3", ang)
        }
        c.restore()
      }
      startled(c, p, r)
    }
    message(c, cards, p, r, m.quiet)
    if (!m.quiet) {
      for (let i = 0; i < 3; i++) burst(c, r - bites[i], 257, 286 + i * 3, 232 - i * 18)
      burst(c, r - 2.865, 150, 272, 436, true)
      burst(c, r - 2.94, 298, 247, 425, true)
    }
  }
}
