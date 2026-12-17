import { ink, random, W, round, floor, max, abs, cos, sin, tau, type Ctx } from "./art.ts"

const dark = "#20182b",
  deep = "#381f30",
  rust = "#713740",
  caramel = "#c3653c",
  peach = "#fa9854",
  light = "#ffe799"
function furniture(layer: () => Ctx) {
  const c = layer(),
    { box, wash, shade, oval, glow, poly } = ink(c),
    r = random(245456)
  box(0, 0, W, 69, wash(0, 69, ["#1b1426", "#321e2c", "#4c2831"]))
  box(0, 58, W, 4, "#221729")
  box(0, 57, W, 1, "#804037")
  box(0, 62, W, 7, wash(62, 68, ["#bd663e", "#78383a", "#3a1c2a"]))
  box(0, 68, W, 3, dark)
  box(0, 71, W, 4, "#1a1431", 0.49)
  box(0, 69, 34, 291, shade(0, 33, [dark, "#70313a", "#542639", "#211c32"]))
  box(31, 69, 2, 291, "#cb7546")
  for (const x of [0, 340]) {
    box(x, 68, 22, 302, shade(x, x + 20, [dark, "#573042", "#884237", "#41202a"]))
    for (let i = 0; i < 88; i++) box(x + r() * 18, 68 + r() * 245, 1, r() * 59, r() > 0.5 ? "#ffa74e" : "#2c1427", 0.1)
  }
  box(339, 69, 2, 299, "#19152c")
  box(342, 70, 1, 299, "#f39c55", 0.87)
  box(347, 70, 3, 299, "#361d2c")
  box(350, 70, 1, 299, "#754243")
  box(0, 360, W, 10, wash(360, 370, ["#9eb2bf", "#313448", "#171527", "#5b3635"]))
  box(0, 368, W, 14, wash(368, 382, ["#f8974e", "#a34734", "#703038"]))
  box(0, 369, W, 1, "#ffd981")
  box(0, 375, W, 2, "#301a2d")
  box(0, 378, W, 1, "#e6934d")
  box(0, 382, W, 98, wash(382, 480, ["#5b2631", "#b45b39", "#bd633a", "#8b4233", "#4d2734"]))
  glow(74, 415, 131, "#ff983b", 0.59)
  for (let i = 0; i < 1200; i++) {
    const y = r() * 95 + 382
    box(r() * W, y, r() * 34 + 3, 1, r() > 0.58 ? "#f7b45d" : "#351327", r() * 0.18)
  }
  for (const y of [393, 427, 464]) {
    box(0, y, W, 1, "#401626", 0.8)
    box(0, y + 1, W, 1, "#ffae55", 0.63)
  }
  for (let i = 0; i < 120; i++) box(37 + r() * 90, 380 + r() * 98, 1 + r() * 16, 1, "#ffdd73", r() * 0.33)
  for (const [x, y, w] of [
    [289, 459, 13],
    [160, 413, 8],
    [35, 469, 13],
    [126, 446, 10],
  ]) {
    oval(x, y, w, 2, "#4b1d25", 0.6)
    oval(x, y, w - 3, 1, "#e57f3d", 0.44)
    box(x - w * 2, y, 4 * w, 1, "#421b2b", 0.68)
  }
  oval(25, 430, 61, 10, "#301429", 0.66)
  for (const [i, xx, yy, w, colour, upper] of [
    [0, -9, 415, 84, "#54273a", "#d26343"],
    [1, -12, 398, 79, "#13313c", "#488376"],
    [2, -14, 384, 72, "#8f372d", "#ff9340"],
  ] as const) {
    box(xx, yy, w, 16, dark)
    box(xx, yy, w - 2, 15, colour)
    poly([xx, yy, xx + 8, yy - 7, xx + w - 8, yy - 7, xx + w, yy], upper)
    box(xx, yy + 1, w - 3, 1, upper)
    box(xx + w - 22, yy + 2, 20, 10, "#cd7950")
    box(xx + w - 20, yy + 3, 18, 8, "#f2b463")
    box(xx + w - 19, yy + 5, 17, 1, "#ffdb8b")
    box(xx + w - 18, yy + 9, 16, 1, "#b46041")
    for (const u of [8, 11, w - 26]) box(xx + u, yy + 1, 1, 12, "#ffba64", 0.74)
    if (i === 1) poly([42, 404, 48, 404, 52, 423, 48, 420, 45, 424], "#8e2837")
    for (let j = 0; j < 4; j++) box(xx + 16 + j * 5, yy + 5, 2 + r() * 2, 3, "#ffc87a", 0.75)
  }
  const pot = layer()
  ;(function () {
    const { box, oval, line, shade, poly } = ink(pot)
    oval(18, 382, 24, 5, dark, 0.82)
    poly([-6, 344, 40, 344, 34, 381, 3, 381], dark)
    poly([-6, 344, 38, 344, 32, 379, 4, 379], shade(0, 36, ["#66323a", "#b45432", "#ec8743", "#ffbd62", "#b95833"]))
    box(-4, 344, 44, 8, rust)
    box(-4, 345, 44, 4, peach)
    box(-4, 345, 44, 1, light)
    box(-3, 353, 39, 3, "#702d30", 0.5)
    for (let x = 0; x < 33; x += 5) box(x, 360, 2, 6, "#facc84", 0.81)
    box(3, 370, 30, 1, "#fbc678")
    oval(17, 344, 22, 3, "#613134")
    for (let i = 0; i < 12; i++) {
      const xx = round((r() - 0.2) * 53),
        yy = round(296 + r() * 41)
      line(16, 344, xx, yy, "#32423a", 2)
      const dir = xx > 19 ? 1 : -1
      const ix = xx + dir * 5
      oval(ix, yy, 7, 5, "#182c33")
      oval(ix, yy - 1, 6, 4, i % 2 ? "#38614b" : "#648044")
      line(ix - 4, yy - 4, ix + 3, yy - 4, "#b4a44b")
      line(xx, yy + 1, xx + dir * 8, yy - 2, "#d5aa52")
      box(ix + 1, yy - 3, 3, 1, "#efb96a")
    }
  })()
  oval(110, 434, 38, 6, "#52212a", 0.8)
  oval(109, 431, 36, 6, "#7d3e33")
  oval(109, 429, 35, 6, "#f3ae61")
  oval(109, 428, 31, 4, "#b6643b")
  oval(130, 407, 13, 13, deep)
  oval(130, 407, 12, 12, "#ce6942")
  oval(130, 406, 11, 11, "#fff0a7")
  oval(130, 407, 8, 8, "#a75738")
  oval(130, 407, 7, 7, "#703032")
  const mug = shade(85, 130, ["#7d3f39", "#c86a41", "#ffd578", "#ffebaa", "#ed9957"])
  box(84, 391, 47, 29, deep)
  oval(107, 419, 23, 10, deep)
  box(85, 391, 45, 29, mug)
  oval(107, 418, 22, 9, mug)
  box(86, 394, 42, 2, "#ad5e3b", 0.39)
  oval(107, 390, 23, 5, "#ffdda0")
  oval(107, 390, 20, 4, "#955331")
  oval(107, 391, 19, 3, "#482129")
  box(96, 390, 19, 1, "#96472a")
  box(115, 391, 6, 1, "#ffac4e")
  box(122, 396, 2, 13, "#fff3bf", 0.8)
  box(126, 396, 1, 10, "#ffef8c", 0.8)
  for (const [i, row] of ["0110110", "1111111", "1111111", "0111110", "0011100", "0001000"].entries())
    for (let k = 0; k < row.length; k++) if (row[k] === "1") box(103 + k * 2, 403 + i * 2, 2, 2, "#b64e33")
  c.globalAlpha = 1
  return { props: c.canvas, pot: pot.canvas }
}
function vine(c: Ctx, t: number, p: number) {
  const { line, poly, box } = ink(c),
    r = random(39158)
  const stem = (base: number, y: number, n: number) => {
    let last = base
    for (let j = 0; j < n; j++) {
      const x = round(base + sin(j * 0.66) * 4 + ((p * 2.5 * sin(t * 2 + j * 0.7) + j * p * 0.54) * j) / n)
      const yy = y + j * 10
      line(last, yy, x, yy + 11, "#243436", 2)
      const d = j % 2 ? 1 : -1
      const len = 7 + floor(r() * 7)
      const s = j % 3
      poly(
        [
          x,
          yy + 4,
          x + 4 * d,
          yy + 1,
          x + 8 * d,
          yy + 1,
          x + len * d,
          yy + 5,
          x + (len + 1) * d,
          yy + 15,
          x + (len - 6) * d,
          yy + 13,
          x + d * 3,
          yy + 10,
        ],
        ["#293b38", "#324c3d", "#486642"][s],
      )
      poly(
        [
          x,
          yy + 4,
          x + 4 * d,
          yy + 1,
          x + 8 * d,
          yy + 1,
          x + len * d,
          yy + 5,
          x + (len + 1) * d,
          yy + 15,
          x + (len - 4) * d,
          yy + 8,
        ],
        ["#546843", "#718445", "#789042"][s],
      )
      line(x, yy + 4, x + d * 8, yy + 7, "#a9a549")
      box(x + 4 * d, yy + 1, 4, 1, "#d3ad57")
      last = x
    }
  }
  stem(344, 52, 12)
  stem(312, 58, 6)
  stem(330, 55, 8)
}
function curtain(c: Ctx, t: number, p: number) {
  const { box, line, poly } = ink(c),
    a = (t * tau) / 9
  for (let y = 61; y < 335; y++) {
    const h = (y - 61) / 274
    const bottom = max(0, (h - 0.49) / 0.51)
    const upper = max(0, (0.49 - h) / 0.49)
    const gust = p * (0.67 + 0.23 * sin(a * 4 - 3.8 * h) + 0.1 * cos(a * 7 - 9 * h))
    const lift = bottom ** 1.52 * gust
    const w = round(22 + upper ** 1.25 * 39 + bottom * 20 + lift * 65 + upper * sin(a * 3 - 5 * h) * 3 * p)
    const start = round(-5 - 4 * upper + bottom ** 2 * 11 + lift * 44)
    const flow = 3 * h + sin(h * 5 - a * 3) * p * 0.36
    const colors = ["#633448", "#8d4750", "#ad5d4a", "#ce754a", "#e28f57", "#f5a963", "#ffca76", "#ffe09e", "#fff0ba"]
    for (let x = 0; x <= w; x++) {
      const z = (x - start) / (w - start),
        fold = sin(z * 17 + flow) + 0.35 * cos(z * 7 + flow)
      const edge = 329 - round(20 * lift + 5 * sin(z * 16 + flow) + 7 * z + 4 * cos(a * 4 + z * 3) * p)
      if (y > edge || x < start) continue
      const n = round(3.35 + 1.95 * fold + 2.1 * z + 1.8 * p * bottom)
      const color = colors[Math.min(8, Math.max(0, n))]
      const border = edge - y === 5 || edge - y === 8 || x === w - 4 || x === w - 7
      const stitch = edge - y === 2 || x === w
      box(x, y, 1, 1, stitch ? "#fff5c2" : border ? "#ae4841" : color)
    }
  }
  poly([0, 185, 26, 193, 24, 201, 0, 196], deep)
  poly([0, 186, 25, 193, 24, 198, 0, 193], caramel)
  line(0, 188, 22, 194, light)
  line(0, 190, 22, 196, "#eb8b47")
  const k = round(5 * p * sin(4 * a))
  line(22, 195, 19 + k, 221, "#9c4833", 2)
  line(22, 195, 19 + k, 221, "#f5b95c")
  box(17 + k, 218, 5, 4, "#793038")
  box(18 + k, 218, 3, 3, light)
  poly([17 + k, 221, 21 + k, 221, 24 + k, 235, 14 + k, 235], "#d4663c")
  line(19 + k, 222, 18 + k, 234, peach)
}
export function room(layer: () => Ctx) {
  const objects = furniture(layer)
  return (c: Ctx, t: number, p: number) => {
    c.globalAlpha = 1
    c.drawImage(objects.props, 0, 0)
    curtain(c, t, p)
    vine(c, t, p)
    c.globalAlpha = 1
    c.drawImage(objects.pot, 0, 0)
    const { box } = ink(c)
    for (let b = 0; b < 3; b++) {
      for (let i = 0; i < 25; i++) {
        const v = i / 25,
          phase = ((t * tau) / 9) * 5 + b * 2.1
        const x = 98 + 9 * b + sin(phase - 5 * v) * (1 + v * 3) + v * v * p * 26
        const y = 385 - i * (1.4 + b * 0.28)
        box(x, y, 1 + 2 * v, 2, "#fff1c0", (0.32 + 0.15 * sin(phase - v * 4)) * (1 - v))
      }
    }
    c.globalAlpha = 1
  }
}

export function cat(c: Ctx, t: number, wake: number) {
  const { box, oval, line, poly, wash, glow } = ink(c),
    a = (t * tau) / 9
  const breathe = round(1.1 * sin(a * 3))
  const fur = "#ee873e",
    stripe = "#ac492d",
    shade = "#c05830",
    white = "#ffdf9d",
    sun = "#ffc368",
    ink1 = "#321b2a"
  const y = 390 + breathe
  oval(265, 430, 86, 12, "#2e1527", 0.65)
  oval(277, 425, 77, 13, "#4d1e2b", 0.7)
  oval(282, y, 61, 37, ink1)
  oval(282, y, 59, 35, wash(y - 35, y + 22, ["#ffbd58", "#e77435", "#a8452c"]))
  oval(310, y + 4, 35, 31, ink1)
  oval(309, y + 3, 34, 30, wash(y - 29, y + 25, ["#ffad48", "#ee7935", "#a84d32"]))
  for (const [x0, h] of [
    [-26, 12],
    [-10, 17],
    [5, 15],
    [23, 15],
    [41, 12],
  ]) {
    const x = 282 + x0,
      b = y - 34 + round(x0 * x0 * 0.005)
    poly([x - 5, b, x + 3, b, x + 7, b + 5, x + 7, b + h, x + 3, b + h - 5, x, b + 4], stripe)
    line(x - 3, b + 1, x, b + 1, "#f69a50")
  }
  oval(255, y + 4, 41, 23, shade)
  oval(254, y + 9, 42, 26, fur)
  oval(277, y + 15, 39, 19, "#f4a152")
  oval(255, y + 17, 42, 16, white)
  for (let j = 0; j < 2; j++) {
    for (let i = 0; i < 64; i++) {
      const x = round(335 - i * 1.02 + 6 * sin(i * 0.087)),
        y0 = round(
          405 + 20 * (1 - Math.exp(-i * 0.14)) + sin(i * 0.14) * 2 - (i / 63) ** 3 * (4 + 2.3 * sin(a * 2) + 8 * wake),
        )
      const k = i < 9 ? 10 : 8
      oval(x, y0, k - j * 2, k - j * 2, j === 0 ? ink1 : i > 52 ? white : i % 17 < 6 ? stripe : fur)
    }
  }
  for (let j = 0; j < 2; j++) {
    const x = 207 + j * 32,
      yy = 421 + j * 2
    oval(x, yy, 17, 8, ink1)
    oval(x, yy - 1, 16, 7, white)
    box(x - 14, yy + 4, 26, 2, "#dda06b")
    line(x - 7, yy + 2, x - 7, yy + 5, "#bd7545")
    line(x - 2, yy + 3, x - 2, yy + 5, "#bd7545")
  }
  const x = 226 - round(2 * wake),
    yy = 390 + round((1 - wake) * 2 * sin(a * 3 + 0.4)) - round(15 * wake)
  c.save()
  c.translate(x, yy)
  for (const s of [-1, 1]) {
    const flick = round(wake * max(0, sin(7 * a + 0.8 * s)) ** 10 * 3)
    const ear = (xy: number[], color: string) =>
      poly(
        xy.map((v, k) => (k % 2 ? v : v * s)),
        color,
      )
    ear([10, -20, 29 + flick, -38, 33 + flick, -38, 36, -25, 36, -6, 17, -4], ink1)
    ear([12, -19, 30 + flick, -36, 32 + flick, -36, 35, -20, 34, -8, 17, -9], sun)
    ear([17, -17, 30 + flick, -31, 32, -25, 33, -10], shade)
    ear([20, -16, 30 + flick, -28, 31, -12], "#fd997b")
  }
  oval(0, 0, 37, 29, ink1)
  oval(0, 1, 35, 27, fur)
  oval(0, -4, 34, 23, sun)
  oval(0, 5, 36, 23, fur)
  oval(0, 7, 38, 19, ink1)
  oval(0, 6, 37, 19, fur)
  oval(-3, 10, 34, 17, "#ffe1a0")
  oval(0, -4, 34, 21, fur)
  oval(-11, 7, 14, 10, white)
  oval(10, 7, 15, 10, white)
  oval(-2, 13, 9, 6, white)
  poly([-8, 4, -3, -10, 0, -13, 4, -5, 8, 5], white)
  for (const j of [-1, 0, 1]) {
    const xx = j * 10,
      b = -25 + abs(j) * 2
    poly([xx - 4, b, xx + 4, b, xx + 2, b + 7, xx, b + (j === 0 ? 11 : 9), xx - 2, b + 8], stripe)
  }
  const blink = max(0, cos(((t - 3.25) * tau * 2) / 9)) ** 290
  for (const s of [-1, 1]) {
    for (let j = 0; j < 2; j++) {
      const y = -5 + j * 7
      poly([s * 32, y - 3, s * 34, y + 3, s * 23, y + 1], stripe)
    }
    const ex = s * 16 - 1,
      ey = 2 - round(4 * wake),
      h = round(5 * wake * (1 - blink))
    if (h <= 1) {
      line(ex - 5, ey - 1, ex - 3, ey + 1, ink1, 2)
      box(ex - 3, ey + 1, 7, 2, ink1)
      line(ex + 3, ey + 1, ex + 5, ey - 1, ink1, 2)
    } else {
      oval(ex, ey, 4, h, ink1)
      box(ex - 2, ey - h + 2, 2, 2, "#ffefc2")
      if (h > 3) box(ex + 1, ey + h - 2, 1, 1, "#f6ae63")
    }
    box(ex - 4, ey + 6, 8, 2, "#f6966e")
    for (let j = 0; j < 2; j++) line(s * 26, 10 + j * 3, s * 42, 7 + j * 8, "#ffe09a")
  }
  poly([-5, 7, 2, 7, -1, 11], deep)
  line(-2, 10, -5, 13, deep)
  line(-2, 10, 1, 13, deep)
  box(-7, 12, 3, 1, deep)
  box(1, 12, 3, 1, deep)
  c.restore()
  glow(214, 399, 76, "#ff9b44", 0.075)
  c.globalAlpha = 1
}
