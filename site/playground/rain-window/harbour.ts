import { W, ink, random, tau, max, round, floor, sin, cos, abs, mod, type Ctx } from "./art.ts"

const sea = 273
const lamps: [number, string, number][] = [
  [19, "#ffb788", 10],
  [45, "#ffe6a0", 12],
  [84, "#96f4fd", 7],
  [112, "#ffa075", 5],
  [157, "#ff915f", 21],
  [159, "#ffeca7", 9],
  [199, "#9df0ff", 7],
  [226, "#f78a8b", 8],
  [255, "#ffe6ac", 10],
  [278, "#ff9a71", 7],
  [306, "#98fbf5", 6],
  [324, "#ffb485", 8],
]
const night = "#161e3c"
function paintCity(layer: () => Ctx) {
  const c = layer(),
    { line, glow, box, wash, oval } = ink(c),
    r = random(1093)
  box(0, 0, W, sea, wash(60, sea, ["#112046", "#29487a", "#527fac", "#78b7cd", "#f4ada4"]))
  glow(160, 230, 128, "#ec9fbb", 0.28)
  for (let j = 0; j < 48; j++) {
    const x = r() * W,
      y = 70 + r() * 155,
      w = 12 + r() * 55
    const col = r() < 0.5 ? "#76b9dd" : "#192759"
    for (let i = 0; i < 16; i++) box(x + r() * w, y + r() * 6, w * r(), 1 + r() * 2, col, 0.022 + r() * 0.055)
  }
  for (let j = 0; j < 3; j++) {
    let noise = 0
    for (let x = 0; x < W; x++) {
      noise = (noise + r() * 3 - 1.5) * 0.91
      const dist = abs(x - 171)
      const y = round(
        211 + 16 * j - dist * (0.29 - j * 0.025) + sin(0.03 * x + j) * 6 + sin(x * 0.11 + j * 43) * 2 + noise,
      )
      box(x, y, 1, sea - y, ["#5876a1", "#3e6191", "#324a7d"][j], 0.82)
      if (r() < 0.16) box(x, y + 5 + 18 * r(), 1 + r() * 1.3, 1, "#ffe1ae", 0.3 + r() * 0.52)
    }
  }
  for (let z = 0; z < 4; z++) {
    let x = -4
    while (x < W) {
      const w = floor(3 + r() * 6 + z * 2.9)
      const h =
        (z === 0 ? 32 : z === 1 ? 22 : z === 2 ? 14 : 7) +
        (1 + abs(x - 160) / 94) * (8 + r() ** 2 * 22) +
        (x > 185 && x < 270 && z === 1 ? 12 : 0)
      const y = round(sea - h),
        col = ["#476699", "#2f5080", "#233d68", "#172b54"][z]
      box(x, y, w, sea - y, col)
      box(x, y, w, 0.9, "#97b1d6", 0.37)
      box(x + w * 0.73, y, w * 0.27, sea - y, "#141c47", 0.4)
      if (r() > 0.35) box(x + 2, y - r() * 6, w / 2, 6, col)
      if (r() > 0.7) {
        box(x + w * 0.6, y - 7, 1, 9, col)
        box(x + w * 0.6, y - 8, 1, 1, "#fca693")
      }
      const step = z > 1 ? 4 : 3
      for (let a = 1; a < w - 2; a += step) {
        for (let b = 3; y + b < sea - 1; b += step) {
          if (r() < 0.48) continue
          const on = r(),
            color = on > 0.8 ? "#fcdf9e" : on > 0.7 ? "#ff9c75" : on > 0.47 ? "#92ddf4" : "#4f79aa"
          box(x + a, y + b, z === 3 ? 2 : 1 + r(), 1 + (z > 1 && r() > 0.6 ? 1 : 0), color, 0.42 + r() * 0.54)
          if (on > 0.94) glow(x + a, y + b, 4, "#ffab6d", 0.3)
        }
      }
      x += w + floor(r() * 3)
    }
  }
  function block(x: number, y: number, w: number, neon: string, lit: string) {
    box(x + 5, y - 3, w - 11, 5, "#283763")
    box(x, y, w, sea - y, "#1b2c51")
    box(x, y, w * 0.68, sea - y, "#2f4772")
    for (let j = y + 3; j < sea - 3; j += 5) {
      box(x, j, w, 3, "#172c54")
      for (let k = 2; k < w - 2; k += 4)
        if (r() > 0.43) box(x + k, j, 3, 2, r() < 0.48 ? lit : "#90c6de", 0.32 + r() * 0.65)
    }
    box(x + 2, y - 1, w - 4, 1, neon)
    glow(x + 4, y, 11, neon, 0.3)
    box(x + w - 3, y, 1, sea - y - 12, neon, 0.74)
    box(x + 0.25 * w, y - 12, 1, 10, "#344779")
    box(x + 0.25 * w, y - 12, 1, 1, "#ffbcab")
  }
  block(212, 189, 18, "#f57991", "#ffe692")
  block(233, 163, 16, "#6ee0ef", "#91eedd")
  block(254, 181, 25, "#ff9583", "#ffcc89")
  block(74, 199, 18, "#f4e2af", "#ffca98")
  block(47, 178, 21, "#68dff4", "#ffbd87")
  box(0, 183, W, 90, wash(182, 272, ["#8ac6db00", "#8abbd649", "#34497953"]))
  const x = 157
  glow(x, 184, 79, "#f68260", 0.35)
  for (let side = -1; side <= 1; side += 2) {
    const a = (y: number) => x + side * (2.5 + 19 * ((y - 168) / 87) ** 2)
    for (let i = 0; i < 86; i++) {
      const y = 167 + i,
        d = a(y)
      box(d - 1, y, 3, 1, "#ac535c")
      box(d, y, 1, 1, i % 6 === 0 ? "#fff8c3" : "#ff9960")
      if (i % 8 === 0) {
        line(d, y, a(y + 8) - side * (4 + i * 0.025), y + 8, "#ffaf67", 1, 0.95)
        line(d - side * (4 + i * 0.025), y, d, y + 7, "#ffcf7e", 1, 0.88)
      }
      if (i % 5 === 0) box(d - side * 2, y, 1, 1, "#fff7b4")
    }
    line(x + side * 4, 197, x + side * 7, 224, "#ffe995")
    line(x + side * 7, 224, x + side * 18, 251, "#ffac73", 2)
  }
  for (let j = 0; j < 8; j++) {
    const y = 174 + 9 * j,
      w = ((j + 1) * (j + 1)) / 6 + 2
    box(x - w, y, w * 2 + 1, 1, "#ffaf67", 0.86)
  }
  line(x, 107, x, 160, "#f3766b")
  for (let j = 0; j < 9; j++) {
    const y = 113 + 6 * j,
      w = 1 + floor(j / 3)
    box(x - floor(w / 2), y, w, 6, j % 2 === 0 ? "#ffb773" : "#fff2c6")
  }
  for (const [y, w] of [
    [144, 3],
    [159, 5],
    [164, 4],
    [196, 9],
    [202, 7],
    [224, 11],
  ]) {
    box(x - w, y, w * 2 + 1, 4, "#70334d")
    box(x - w - 1, y - 1, w * 2 + 3, 1, "#ffe597")
    for (let i = 0; i < w * 2 + 1; i += 2) box(x - w + i, y, 1, 2, "#ffb466")
    box(x - w, y + 3, w * 2 + 1, 1, "#ff824e")
    glow(x, y, w * 2.3, "#ff8555", 0.43)
  }
  glow(x, 129, 22, "#ff9b7e", 0.27)
  glow(x, 161, 17, "#ff8863", 0.43)
  glow(x, 207, 25, "#ffb276", 0.32)
  glow(x, 109, 6, "#ff6a5b", 0.67)
  box(x, 108, 1, 2, "#fff7ca")
  for (let i = 0; i < 83; i++) {
    const a = floor(r() * W),
      top = 252 + r() * 18
    box(a, top, 3 + r() * 10, sea - top, "#142247")
    box(a, top, 1 + r() * 8, 1, "#7ba5c8", 0.65)
    if (i % 3) box(a, top + 3, 1 + r() * 2, 1, "#ffd392")
  }
  box(0, sea - 2, W, 2, night)
  box(0, sea, W, 100, wash(sea, 369, ["#25305c", "#345486", "#183960", "#10213f"]))
  for (const [xx, col, w] of lamps) {
    glow(xx, sea - 5, w * 1.45, col, 0.4)
    for (let i = 0; i < 12; i++) box(xx + (r() - 0.5) * w * 1.5, sea - r() * 5 - 2, 1 + r() * 2, 1, col)
    for (let i = 0; i < 58; i++) {
      const y = sea + i,
        wave = Math.sin(i * 1.5) * 2
      const width = w * (0.38 + i / 90)
      box(xx + wave - width, y, 2 * width, 1, col, (1 - i / 61) * (0.04 + r() * 0.19))
    }
  }
  for (let i = 0; i < 2800; i++) {
    const x = r() * W,
      y = sea + r() * 86
    box(x, y, r() * 8, 1, r() > 0.5 ? "#90cff7" : "#101c3c", r() * 0.32)
  }
  function building(x: number, y: number, w: number) {
    box(x, y, w, 363 - y, "#181f39")
    box(x + 3, y, w * 0.78, 360 - y, "#222d49")
    box(x - 4, y - 3, w + 8, 4, "#151e39")
    box(x - 4, y - 3, w + 8, 1, "#76a7be")
    box(x + 9, y - 13, 12, 10, "#1b2643")
    box(x + 13, y - 19, 1, 8, "#101832")
    for (let yy = y + 8; yy < 350; yy += 19) {
      box(x + 1, yy - 1, w - 2, 14, "#101c35")
      for (let xx = x + 5; xx < x + w - 6; xx += 10) {
        const on = r()
        const win = on > 0.67 ? "#ffbc70" : on > 0.5 ? "#86bfcf" : "#364568"
        box(xx, yy, 8, 10, win)
        box(xx + 4, yy, 1, 10, "#16203f")
        box(xx, yy + 3, 8, 1, "#282543", 0.8)
        if (on > 0.67) {
          box(xx, yy, 8, 2, "#ffe39d")
          glow(xx + 3, yy + 5, 12, "#ffa55c", 0.26)
        }
      }
      box(x - 2, yy + 10, w + 4, 3, "#10192f")
      box(x - 2, yy + 6, w + 4, 1, "#1b253e")
      for (let xx = x; xx < x + w; xx += 4) box(xx, yy + 6, 1, 5, "#121a35")
    }
  }
  building(-1, 226, 59)
  building(304, 216, 53)
  building(276, 252, 52)
  const leaves = (x: number, y: number, w: number, h: number) => {
    for (let i = 0; i < 96; i++) {
      const xx = x + (r() - 0.5) * w,
        yy = y + r() * h * 0.7 + 5 * cos(xx * 0.25)
      oval(xx, yy, 3 + r() * 6, 3 + r() * 7, "#101b36")
      for (let z = 0; z < 9; z++)
        box(xx + r() * 9 - 6, yy + r() * 10 - 12, 1 + r() * 4, 1 + r() * 2, r() > 0.29 ? "#21455b" : "#347073", 0.75)
    }
  }
  leaves(28, 308, 114, 53)
  leaves(320, 297, 160, 70)
  for (let i = 0; i < 64; i++) {
    const x = r() * W,
      y = 333 + r() * 16
    box(x, y, 4 + r() * 12, 23, "#132342")
  }
  for (const [x, y, k] of [
    [87, 225, 1],
    [293, 165, 2],
  ]) {
    box(x, y, 2 * k, 170, "#121c35")
    box(x, y, 1, 140, "#50597a")
    for (let i = 0; i < 2; i++) {
      box(x - 7 * k, y + 6 + i * 9, 16 * k, 2, "#151b32")
      for (let j = 0; j < 3; j++) box(x - 6 * k + 6 * j * k, y + 3 + i * 9, k + 1, 4, "#151e35")
    }
  }
  for (const [a, b, ya, yb, bend] of [
    [0, 87, 199, 229, 6],
    [0, 87, 213, 240, 5],
    [87, 293, 230, 170, 27],
    [87, 293, 240, 181, 26],
    [293, 360, 171, 114, 9],
    [293, 360, 181, 128, 9],
  ]) {
    for (let x = a; x <= b; x++) {
      const u = (x - a) / (b - a)
      box(x, ya + u * (yb - ya) + 4 * bend * u * (1 - u), 1, 1, night, 0.86)
    }
  }
  for (const x of [72, 248]) {
    const y = x === 72 ? 292 : 281
    box(x, y, 2, 80, "#151c32")
    line(x, y + 4, x + 7, y - 4, "#1a223b", 2)
    box(x + 7, y - 4, 7, 2, night)
    glow(x + 10, y, 19, "#ff995c", 0.67)
    glow(x + 10, y, 7, "#ffdc85", 0.8)
    box(x + 7, y - 2, 6, 2, "#fff9ca")
  }
  box(0, 346, W, 32, "#111a35")
  box(0, 344, W, 2, "#769eb5")
  for (let i = 0; i < 550; i++)
    box(r() * 360, 346 + r() * 14, r() * 6, 1, r() > 0.26 ? "#517095" : "#dfc597", 0.16 + r() * 0.42)
  for (let i = 0; i < 32000; i++) box(r() * 360, 64 + r() * 300, 1, 1, r() > 0.5 ? "#bfd0f2" : "#070e36", r() * 0.062)
  c.globalAlpha = 1
  return c
}
export function harbour(layer: () => Ctx) {
  const city = paintCity(layer),
    c = layer(),
    { line, box, glow } = ink(c)
  const frost = layer()
  frost.filter = "blur(2.25px)"
  frost.drawImage(city.canvas, 0, 0)
  frost.filter = "none"
  const r = random(318132)
  const rain = Array.from({ length: 600 }, (_, i) => ({
    x: r() * W,
    y: r() * 300,
    speed: (i < 320 ? 7 : i < 535 ? 12 : 15) + floor(r() * 6),
    size: i < 320 ? 2 + r() * 5 : i < 535 ? 5 + r() * 5 : 9 + r() * 12,
    a: r() * 0.22 + (i < 320 ? 0.055 : i < 535 ? 0.18 : 0.27),
  }))
  return (target: Ctx, t: number) => {
    c.globalAlpha = 1
    c.drawImage(city.canvas, 0, 0)
    const angle = (t * tau) / 9
    const twinkle = 0.3 + 0.7 * max(0, cos(angle * 6)) ** 5
    glow(157, 107, 6, "#ff453b", twinkle)
    box(157, 107, 1, 1, "#fff0d2", twinkle)
    const noise = random(19556)
    for (const [x, col, w] of lamps) {
      for (let i = 0; i < 41; i++) {
        const y = noise() ** 1.5 * 60
        const dx = (noise() - 0.5) * (w + y * 0.3)
        const a = (0.42 + 0.44 * sin(i * 9.1 + x + angle * (3 + (i % 4)))) * (1 - y / 72)
        if (a > 0) box(x + dx + sin(angle * 3 + y * 0.56) * 3, sea + y, 1 + noise() * 6, 1, col, a)
      }
    }
    for (let i = 0; i < 105; i++) {
      const x = noise() * 334,
        y = sea + noise() * 69,
        p = mod(noise() + (t * (4 + (i % 5))) / 9, 1)
      if (p > 0.52 || x < 80 || x > 249) continue
      box(x - p * 9, y, 2 * p * 9, 1, "#b2e1ed", (0.5 - p) * 0.54)
      box(x, y - 1, 1, 1, "#d8e9ed", (0.5 - p) * 0.58)
    }
    for (const d of rain) {
      const y = mod(d.y + (t * d.speed * 300) / 9, 300),
        x = mod(d.x - y * 0.138 + 4 * sin(angle * 2 + d.y * 0.005), 360)
      line(x, 63 + y, x - d.size * 0.138, 63 + y + d.size, "#cff1ff", 1, d.a)
    }
    for (let i = 0; i < 65; i++) {
      const x = noise() * W,
        y = 345 + 14 * noise(),
        p = mod(noise() + (t * (8 + (i % 4))) / 9, 1)
      if (p < 0.27) {
        const h = p * (0.27 - p) * 175
        box(x - 8 * p, y - h, 1, 1, "#adcced", 0.82)
        box(x + 10 * p, y - h * 0.72, 1, 1, "#d9ebff", 0.84)
        box(x - 9 * p, y, 17 * p, 1, "#93cfea", 0.5)
      }
    }
    c.globalAlpha = 1
    target.globalAlpha = 1
    target.drawImage(c.canvas, 0, 0)
    return frost.canvas
  }
}
