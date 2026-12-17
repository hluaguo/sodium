const W = 360,
  H = 450,
  horizon = 238
type RGB = [number, number, number]
const rgb = (s: string): RGB => [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)]
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const clip = (x: number) => Math.min(1, Math.max(0, x))
const blend = (a: RGB, b: RGB, t: number): RGB => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]
const color = (a: RGB) => "rgb(" + a.map(Math.round).join(" ") + ")"
const smooth = (a: number, b: number, x: number) => {
  const t = clip((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const sunY = (p: number, power: number) => 115 + 125 * (0.23 * p + 0.77 * p ** power)
export const sunX = (p: number) => 45 + 270 * p
const palettes = [
  ["234c89", "538dc0", "8ec8de", "ffba93", "ffecae", "ffecab", "ffe8ab", "c79691", "827293", "526799", "29477a"],
  ["302c6a", "61508f", "b36d94", "fe896d", "ffc176", "ffdc8e", "ffd180", "ec7d72", "a0577c", "5f4c7e", "283464"],
  ["141637", "242653", "39366f", "67508a", "b65985", "fa7868", "ff986c", "81496d", "483764", "2b285a", "161934"],
].map((a) => a.map(rgb))
const stops = [0, 55, 108, 160, 210, 237, 238, 248, 266, 290, 326]
const makePalette = (p: number) =>
  palettes[0].map((c, i) => blend(blend(c, palettes[1][i], smooth(0.03, 0.52, p)), palettes[2][i], smooth(0.52, 1, p)))
const noise = new Float32Array(W * H)
let seed = 96679
function rand() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
for (let i = 0; i < noise.length; i++) noise[i] = rand() - 0.5
export function paint(c: CanvasRenderingContext2D, p: number, power: number) {
  seed = 22543
  const sun = sunX(p),
    ySun = sunY(p, power),
    r = 22
  const night = smooth(0.44, 1, p),
    dusk = smooth(0.03, 0.58, p)
  const shade = (light: string, mid: string, dark: string) =>
    color(blend(blend(rgb(light), rgb(mid), dusk), rgb(dark), night))
  const box = (x: number, y: number, w: number, h: number, fill: string, a = 1) => {
    c.fillStyle = fill
    c.globalAlpha = a
    c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
  }
  const line = (x: number, y: number, x2: number, y2: number, col: string, size = 1, a = 1) => {
    const steps = Math.max(Math.abs(x - x2), Math.abs(y - y2), 1)
    for (let i = 0; i <= steps; i++) box(lerp(x, x2, i / steps), lerp(y, y2, i / steps), size, size, col, a)
  }
  const oval = (x: number, y: number, rx: number, ry: number, col: string, a = 1) => {
    for (let u = -Math.round(ry); u <= Math.round(ry); u++) {
      const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (u * u) / (ry + 0.32) ** 2)))
      box(x - w, y + u, w * 2 + 1, 1, col, a)
    }
  }
  const palette = makePalette(p)
  const sky = c.createImageData(W, 330)
  let section = 1
  for (let y = 0; y < 330; y++) {
    while (y > stops[section] && section < stops.length - 1) section++
    const row = blend(
      palette[section - 1],
      palette[section],
      clip((y - stops[section - 1]) / (stops[section] - stops[section - 1])),
    )
    const band = ((y % 4) / 4 - 0.5) * 1.4
    for (let x = 0; x < W; x++) {
      const i = y * W + x,
        dx = x - sun,
        dy = y - ySun
      const radius = Math.sqrt(dx * dx + dy * dy)
      const glow =
        y < horizon
          ? Math.exp(-radius / 49) * (0.7 + night * 0.28)
          : Math.max(0, 1 - (y - horizon) / 118) * Math.exp(-Math.abs(dx) / 42) * 0.54
      const v = noise[i] * 8 + band
      sky.data[4 * i] = row[0] + glow * (318 - row[0]) + v
      sky.data[4 * i + 1] = row[1] + glow * (241 - row[1]) + v
      sky.data[4 * i + 2] = row[2] + glow * (147 - row[2]) + v
      sky.data[4 * i + 3] = 255
    }
  }
  c.putImageData(sky, 0, 0)
  const ink = "#12132b",
    deep = "#101326"
  box(0, 330, 360, H - 330, deep)
  const starlight = clip((p - 0.28) / 0.55)
  for (let i = 0; i < 151; i++) {
    const x = rand() * 360,
      y = rand() * 177
    const a = starlight * (0.65 + 0.35 * Math.sin(i + p * 43)) * clip((192 - y) / 51)
    box(x, y, 1, 1, "#fff3c9", a)
    if (i % 18 === 0) {
      box(x - 1, y, 3, 1, "#fff6d8", a * 0.65)
      box(x, y - 2, 1, 5, "#fff6d8", a * 0.67)
    }
  }
  const bottom = shade("facbab", "ff9c78", "cd6a86"),
    middle = shade("ede4d2", "ee8290", "674382"),
    top = shade("a4bbd2", "a15e8a", "383367")
  function cloud(x: number, y: number, w: number, h: number, n: number, close: boolean) {
    const s = x + (close ? 19 : 10) * p
    const bumps = Array.from({ length: n }, () => {
      const x = rand()
      return { x, w: 0.04 + rand() * 0.16, h: (0.16 + 0.84 * Math.sin(x * Math.PI)) * (0.32 + 0.75 * rand()) }
    })
    const profile = Array.from({ length: Math.floor(w) }, (_, i) =>
      Math.floor(
        h * bumps.reduce((m, z) => Math.max(m, z.h * Math.sqrt(Math.max(0, 1 - ((i / w - z.x) / z.w) ** 2))), 0) +
          (rand() - 0.5) * 1.6,
      ),
    )
    for (let i = 0; i < w; i++) {
      const t = profile[i] || 0,
        yy = y - Math.floor((i / w) * 4)
      if (t < 1) continue
      const light = t * 0.48 + 1.4 * Math.sin(i * 0.16) + 0.4 * rand()
      box(s + i, yy - t, 1, t, bottom, close ? 0.88 : 0.58)
      box(s + i, yy - t, 1, Math.max(1, t - 2), middle, close ? 0.92 : 0.75)
      if (t > 5) box(s + i, yy - t, 1, Math.max(1, t - light), top, close ? 0.9 : 0.52)
      if (i % 5 === 0) box(s + i, yy - 1 + rand() * 3, 3 + rand() * 7, 1, bottom, 0.62)
    }
    for (let k = 0; k < n; k++) box(s + rand() * w - 8, y + rand() * 6 - 2, 3 + rand() * 20, 1, bottom, 0.44)
  }
  cloud(-69, 119, 187, 38, 26, true)
  cloud(209, 106, 220, 39, 30, true)
  cloud(42, 86, 74, 7, 11, false)
  cloud(109, 149, 93, 5, 17, false)
  cloud(-67, 178, 197, 22, 24, true)
  cloud(236, 184, 187, 34, 20, true)
  cloud(165, 132, 88, 6, 13, false)
  cloud(63, 206, 127, 4, 17, false)
  for (let i = 0; i < 95; i++) {
    const x = rand() * 408 - 39,
      y = 95 + Math.sqrt(rand()) * 132
    box(x + 8 * p, y, 2 + rand() * 30, rand() * 0.9 + 0.4, i % 3 ? bottom : top, 0.14 + rand() * 0.25)
  }
  for (let k = 0; k <= 44; k++) {
    const t = k / 44
    const xx = sunX(t),
      yy = sunY(t, power)
    if (Math.hypot(xx - sun, yy - ySun) > r + 5) {
      const long = k % 11 === 0
      box(xx, yy - (long ? 2 : 0), long ? 2 : 1, long ? 5 : 2, t < p ? "#fffcdb" : "#fff8dd", t < p ? 0.95 : 0.65)
    }
  }
  c.save()
  c.beginPath()
  c.rect(0, 0, W, horizon)
  c.clip()
  for (let rr = r + 9; rr > r; rr -= 3) oval(sun, ySun, rr, rr, "#fff194", 0.08)
  for (let i = -r; i <= r; i++) {
    const w = Math.sqrt((r + 0.36) ** 2 - i * i)
    const shadeSun = blend([255, 255, 218], [255, 209 - 66 * night, 113 - 33 * night], (i + r) / (r * 2))
    box(sun - Math.round(w), ySun + i, Math.round(w) * 2 + 1, 1, color(shadeSun))
  }
  c.restore()
  for (let i = 0; i < 5; i++) {
    const x = 182 + Math.cos(i * 5) * 23 + p * 53 + i * 6,
      y = 173 - 8 * Math.sin(i * 9) - p * 35
    const h = 1 + Math.round(1.22 * Math.sin(p * 38 + i * 3))
    line(x - 3, y - h, x, y, ink, 1, 0.74)
    line(x, y, x + 3, y - h - 1, ink, 1, 0.74)
  }
  const ripples = [
    shade("39638b", "863f70", "1f2855"),
    shade("acd2cb", "ffc590", "984675"),
    shade("ffe6b6", "ffad7d", "bb6880"),
    shade("384d7b", "5a3969", "11194b"),
  ]
  for (let i = 0; i < 1800; i++) {
    const y = horizon + rand() * 88,
      dep = (y - horizon) / 90
    const x = rand() * 367 - 5 + Math.sin(i * 9 + p * 31) * (1 + dep * 4)
    box(x, y, 1 + rand() * (2 + dep * 12), 1, ripples[i % 4], 0.16 + rand() * 0.49)
  }
  for (let i = 0; i < 505; i++) {
    const dy = rand() * 83,
      x = sun + (rand() + rand() - 1) * (20 + dy * 0.46) + Math.sin(i + 36 * p) * 3
    const alpha = clip((1 - dy / 103) * (0.26 + rand()) * (1 - 0.19 * night))
    box(x - 2, horizon + dy, 1 + rand() * (8 + dy * 0.08), 1, i % 3 ? "#ffdfa4" : "#fffcd0", alpha)
  }
  const shore = (pts: number[][], base: number, col: string, rough: number) => {
    for (let i = 1; i < pts.length; i++) {
      const [x, y] = pts[i - 1],
        [x1, y1] = pts[i]
      for (let u = x; u < x1; u++) {
        const height = lerp(y, y1, (u - x) / (x1 - x)) + rough * (Math.sin(u * 0.49) + rand() * 2 - 1)
        box(u, height, 1, base - Math.round(height), col)
      }
    }
  }
  const far = shade("947d91", "a5546b", "482f64"),
    near = shade("48547c", "643b60", "292554")
  shore(
    [
      [0, 196],
      [31, 200],
      [48, 210],
      [64, 211],
      [85, 223],
      [102, 222],
      [123, 231],
      [145, 238],
    ],
    238,
    far,
    0.55,
  )
  shore(
    [
      [227, 238],
      [246, 232],
      [259, 231],
      [274, 223],
      [296, 230],
      [310, 235],
      [323, 233],
      [341, 221],
      [360, 213],
    ],
    238,
    far,
    0.72,
  )
  shore(
    [
      [0, 210],
      [12, 208],
      [28, 218],
      [50, 217],
      [82, 231],
      [99, 235],
      [106, 240],
    ],
    240,
    near,
    0.64,
  )
  shore(
    [
      [316, 240],
      [337, 230],
      [360, 229],
    ],
    240,
    near,
    0.6,
  )
  for (let i = 0; i < 95; i++) {
    const x = rand() * 85,
      h = (1 - x / 91) * (4 + rand() * 23)
    box(x, 241 - h, rand() * 5 + 2, h, near)
    if (i % 3 === 0) {
      box(x, 242 - h + 1, 2, 1, "#ffbf6d", 0.26 + 0.74 * night)
      box(x, 245 + rand() * 7, 1 + rand() * 2, 1, "#ffb76d", 0.15 + 0.6 * night)
    }
  }
  const sail = 229 - p * 56
  for (let i = 0; i < 24; i++)
    box(sail - 1 - Math.floor(i * 0.44), 242 + i, 1 + Math.floor(i * 0.44), 1, "#fff1c5", 0.91)
  for (let i = 0; i < 17; i++) box(sail + 1, 249 + i, 1 + Math.floor(i * 0.5), 1, "#ffd8ab", 0.9)
  box(sail, 241, 1, 27, ink)
  box(sail - 14, 267, 27, 1, ink)
  box(sail - 11, 268, 22, 2, ink)
  box(sail - 19, 271, 32, 1, "#ffddae", 0.84)
  box(sail + 15, 273, 13, 1, "#ffddae", 0.56)
  for (let i = 0; i < 14; i++) box(sail + rand() * 15 - 9, 272 + rand() * 12, 3 + rand() * 6, 1, near, 0.48)
  const bushes = (from: number, to: number, height: number, dip: number, col: string) => {
    for (let i = from; i <= to; i += 3) {
      const y = height + (dip * (i - from)) / (to - from) + 6 * Math.sin(i * 0.19) + rand() * 8
      box(i, y, 5, Math.max(0, 350 - y), col)
      for (let j = 0; j < 7; j++) {
        const z = rand() * 3 + 1
        oval(i + rand() * 6, y - rand() * 6, z, z, col)
      }
    }
  }
  const shrub = shade("283955", "342543", "151732")
  bushes(-12, 89, 269, 59, shrub)
  bushes(255, 365, 320, -45, shrub)
  box(0, 330, 360, 10, ink)
  box(0, 334, 360, 2, near)
  box(0, 338, 360, 30, deep)
  for (let i = 0; i < 20; i++) {
    box(i * 20, 314, 1, 18, shrub)
    box(i * 20, 315, 20, 1, shrub)
    box(i * 20, 321, 20, 1, shrub)
  }
  const wire = (x1: number, y1: number, x2: number, y2: number, drop: number, col: string) => {
    for (let i = 0; i <= x2 - x1; i++) {
      const t = i / (x2 - x1)
      box(x1 + i, lerp(y1, y2, t) + drop * 4 * t * (1 - t), 1, 1, col)
    }
  }
  for (const x of [17, 347]) {
    box(x, 137, 4, 205, ink)
    for (const y of [149, 161, 281]) {
      box(x - 10, y, 24, 2, ink)
      for (let f = -7; f < 12; f += 9) box(x + f, y - 4, 2, 4, ink)
    }
    line(x - 10, 151, x, 165, ink)
    line(x + 12, 151, x + 3, 164, ink)
    box(x - 3, 194, 9, 19, ink)
    box(x - 3, 199, 9, 1, near)
  }
  wire(-20, 119, 17, 145, 3, ink)
  wire(-5, 151, 20, 158, 1, ink)
  wire(349, 146, 404, 110, 6, ink)
  wire(350, 158, 404, 135, 8, ink)
  wire(-8, 276, 366, 277, 10, shrub)
  wire(-6, 280, 366, 281, 10, ink)
  function carriage(x: number, front: boolean) {
    const red = shade("c34837", "bc473c", "692644"),
      metal = shade("e4d2b0", "f7be86", "a77982")
    box(x, 303, 114, 25, ink)
    box(x + 2, 301, 110, 2, ink)
    for (const i of [13, 40, 67, 94]) box(x + i, 299, 12, 3, ink)
    box(x + 1, 304, 112, 21, metal)
    box(x + 1, 317, 112, 3, red)
    box(x + 1, 322, 112, 2, red)
    for (let i = 0; i < 9; i++) {
      const w = i % 3 === 1 ? 9 : 11,
        b = x + i * 12 + 3
      if (i % 3 === 1) {
        box(b, 305, w + 1, 19, near)
        box(b + 1, 305, w - 1, 18, metal)
        box(b + 4, 305, 1, 18, near)
      }
      box(b, 306, w, 11, ink)
      box(b + 1, 307, w - 2, 8, "#ffdd8e")
      box(b + 1, 307, w - 2, 2, "#fff5bb")
      if (i % 3 === 1) box(b + 4, 306, 1, 11, ink)
      if (i % 3 !== 1) {
        const j = b + 2 + ((i * 7 + (front ? 0 : 3)) % 5)
        box(j, 311, 2, 3, shrub)
        box(j - 1, 313, 4, 3, shrub)
      }
    }
    if (front) {
      box(x + 109, 306, 5, 11, ink)
      box(x + 112, 319, 3, 2, "#fff5c5")
      box(x + 2, 319, 2, 2, red)
    }
    box(x + 6, 328, 15, 2, ink)
    box(x + 91, 328, 15, 2, ink)
  }
  const train = Math.round(-161 + 479 * p)
  line(train + 50, 301, train + 42, 289, ink)
  line(train + 42, 289, train + 53, 287, ink)
  carriage(train - 116, false)
  carriage(train, true)
  box(0, 330, 360, 1, "#805465")
  for (let i = 0; i < 5; i++) wire(-4, 334 + i * 2, 370, 335 + i * 2, 1, i % 2 ? ink : deep)
  bushes(-19, 86, 309, 54, deep)
  bushes(268, 374, 359, -55, deep)
  for (let i = 0; i < 135; i++) {
    const x = rand() * 360,
      h = 7 + rand() * 7 + Math.max(0, Math.abs(x - 180) - 88) * 0.32
    line(x, 349, x - 4 - rand() * 7, 349 - h, deep)
  }
  c.globalAlpha = 1
}
