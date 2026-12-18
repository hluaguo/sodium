import {
  type C,
  type Surface,
  sprite,
  rand,
  PI,
  TAU,
  cos,
  sin,
  radial,
  cast,
  path,
  oval,
  stroke,
  bean,
  line,
  ice,
  noise,
  star,
  W,
  H,
  lettering,
  mono,
  uncast,
} from "./draw.ts"
function fir(c: C, x: number, y: number, a: number, L: number) {
  const r = rand(1710 + Math.floor(a * 190))
  c.save()
  c.translate(x, y)
  c.rotate(a)
  cast(c, 3, 2, 3, "#41080da8")
  line(c, 0, 0, L, 0, 3.7, "#433516")
  const colors = ["#032916", "#014228", "#24653a", "#438453", "#1e5934", "#095336", "#48834b"]
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < L * 1.6; i++) {
      const t = i / (L * 1.6),
        s = i % 2 ? 1 : -1,
        k = 0.8 - 0.42 * t
      const len = (0.68 + r() * 0.58) * k * (j === 2 ? 23 : 36)
      const x = L * t - 0.7,
        y = (r() - 0.5) * 7
      const end = x + len * (0.62 + r() * 0.42),
        v = y + s * len * (0.26 + r() * 0.82)
      const p = c.makePath()
      p.moveTo(x - 2, y)
      p.quadraticCurveTo(x + len * 0.49, y + s * len * 0.32, end, v)
      p.quadraticCurveTo(x + len * 0.33, y + s * len * 0.1, x - 2, y)
      if (j > 0) uncast(c)
      const col = colors[Math.floor(r() * 4) + (j ? j : 0)]
      path(c, p, col, col, 0.62)
      if (j && r() > 0.61) line(c, x + len * 0.27, y + s * len * 0.15, end, v, 0.45, "#badb8c99")
    }
  }
  c.restore()
}
function bough(c: C, x: number, y: number, a: number, s: number) {
  c.save()
  c.translate(x, y)
  c.rotate(a)
  c.scale(s, s)
  fir(c, 0, 0, -0.57, 86)
  fir(c, 0, 0, 0.52, 88)
  fir(c, 0, 0, -0.015, 100)
  for (const [u, v, r] of [
    [33, 12, 10],
    [48, -2, 11],
    [29, -11, 9],
  ]) {
    cast(c, 3, 2.2, 3, "#310a08a8")
    bean(c, u, v, r, "#ff8272", "#de1622", "#550d15")
    uncast(c)
    oval(c, u + 2, v - 3, 1.4, 1.4, "#5b241a")
  }
  c.restore()
}
function cane(c: C, x: number, y: number, a: number, s: number) {
  c.save()
  c.translate(x, y)
  c.rotate(a)
  c.scale(s, s)
  const curve = c.makePath("M0 106 V24 A24 24 0 0 1 48 24 V32")
  cast(c, 6, 5, 6, "#350205b8")
  stroke(c, curve, 18, "#8d2117")
  uncast(c)
  for (const [dx, w, base, red] of [
    [1.7, 17, "#cc9873", "#aa0915"],
    [0.9, 16, "#ffedc9", "#e20f21"],
    [-0.75, 11, "#fff6df", "#f63232"],
    [-2.3, 4, "#ffffff", "#fc6656"],
  ] as const) {
    c.save()
    c.translate(dx, dx)
    stroke(c, curve, w, base)
    c.lineWidth = w
    c.strokeStyle = red
    c.setLineDash([10, 12])
    c.lineDashOffset = -2 + dx * 0.48
    c.lineCap = "butt"
    c.stroke(curve)
    c.restore()
  }
  c.save()
  c.translate(-3.1, -3.1)
  stroke(c, curve, 1.6, "#ffffff90")
  c.restore()
  c.restore()
}
function flake(c: C, x: number, y: number, r: number, rot: number) {
  c.save()
  c.translate(x, y)
  c.rotate(rot)
  c.scale(r / 24, r / 24)
  const p = c.makePath()
  for (let i = 0; i < 6; i++) {
    const turn = (TAU * i) / 6,
      cd = cos(turn),
      sd = sin(turn)
    const map = (x: number, y: number) => [x * cd - y * sd, y * cd + x * sd] as const
    p.moveTo(0, 0)
    p.lineTo(...map(0, 23))
    p.moveTo(...map(-5, 17))
    p.lineTo(...map(0, 12))
    p.lineTo(...map(5, 17))
  }
  cast(c, 3, 2, 2, "#6705108a")
  ice(c, p, 3.2)
  c.restore()
}
const gold = "#ffe18f"
export function background(d: Surface, cover: boolean) {
  return sprite(d, 0, 0, W, H, (c) => {
    const r = rand(58)
    c.fillStyle = radial(c, 202, 215, 438, "#d72c32", "#c01422", "#ac0c1c", "#7c0715")
    c.fillRect(0, 0, W, H)
    for (let j = 0; j < 1800; j++) {
      const x = r() * W,
        y = r() * H
      line(c, x, y, x + r() * 14, y + r() * 5, 0.7, r() > 0.5 ? "#55031410" : "#ffddbc0a")
    }
    for (let j = 0; j < 2200; j++) {
      const x = r() * W,
        y = r() * H
      if (x > 66 && x < 366 && y > 12 && y < 127) continue
      const z = 0.17 + r() ** 5 * 0.77
      oval(c, x, y, z, z, "#fff8cc" + (r() > 0.84 ? "8b" : "36"))
    }
    cane(c, -3, 161, -0.38, 0.94)
    cane(c, 376, 427, 0.38, 1.05)
    flake(c, 362, 162, 22, 0.22)
    flake(c, 72, 419, 19, -0.2)
    flake(c, 24, 335, 14, 0.35)
    flake(c, 90, 126, 13, -0.13)
    flake(c, 395, 307, 13, 0.5)
    bough(c, -19, -6, 0.66, 0.94)
    bough(c, 451, -16, 2.32, 1.02)
    bough(c, -18, 590, -0.56, 1.3)
    bough(c, 452, 600, -2.35, 0.99)
    for (const [x, y, R] of [
      [96, 318, 5],
      [348, 391, 4],
      [302, 485, 6],
      [150, 139, 5],
      [22, 121, 5],
      [77, 227, 3],
      [395, 216, 6],
      [267, 551, 3],
      [33, 458, 6],
      [335, 89, 3],
      [125, 490, 4],
      [373, 555, 4],
    ]) {
      bean(c, x, y, R, "#fffcc5", "#fcc963", "#894614")
    }
    for (const [x, y, q] of [
      [124, 175, 9],
      [340, 121, 4],
      [37, 277, 6],
      [354, 279, 7],
      [317, 431, 8],
      [111, 457, 5],
      [375, 340, 5],
      [21, 382, 5],
      [286, 132, 8],
      [87, 545, 4],
      [300, 29, 3],
    ]) {
      star(c, x, y, q, gold, 0.03)
    }
    const colors = ["#ffedb9", "#ffcc58", "#3bb283", "#fff0da"]
    for (let i = 0; i < 75; i++) {
      const x = r() * W,
        y = 95 + r() * (H - 96)
      if (x > 101 && x < 334 && (y > 440 || y < 130)) continue
      const a = r() * PI
      line(c, x + 1, y + 2, x + cos(a) * 5 + 1, y + sin(a) * 5 + 2, 2.9, "#630e1f7c")
      line(c, x, y, x + cos(a) * 5, y + sin(a) * 5, 2.5, colors[i % 4])
    }
    noise(c, 12)
    if (!cover) clock(c)
  })
}
function clock(c: C) {
  c.save()
  c.translate(216, 96)
  const x = -48
  stroke(c, "M" + (x - 8) + " -5 l-3 3 M" + (x + 8) + " -5 l3 3", 2.45, gold)
  c.beginPath()
  c.arc(x, 4, 7.7, 0, TAU)
  c.strokeStyle = gold
  c.lineWidth = 1.85
  c.stroke()
  line(c, x, 4, x, 0, 1.45, gold)
  line(c, x, 4, x + 3.3, 4, 1.5, gold)
  lettering(c, "6:00 PM", 12, 10.6, "690 17.8px " + mono, gold, 0.62)
  for (const k of [-1, 1]) {
    const a = 66
    line(c, a * k, 4, (a + 23) * k, 4, 0.9, "#ffdf9485")
    star(c, (a + 30) * k, 4, 3.6, gold)
  }
  c.restore()
}
