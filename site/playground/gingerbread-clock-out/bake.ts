import { type C, type Surface, type Sprite, sprite, rand, ice, path, floor, min, sat, mix, oval } from "./draw.ts"
function toast(c: C, d: number, seed: number) {
  const { width: w, height: h } = c.canvas,
    im = c.getImageData(0, 0, w, h),
    a = im.data,
    r = rand(seed)
  const f = new Float32Array(w * h)
  for (let j = 0; j < f.length; j++) f[j] = a[4 * j + 3] > 120 ? 999 : 0
  for (let j = w; j < f.length; j++)
    if (f[j]) f[j] = min(f[j - 1] + 1, f[j - w] + 1, f[j - w - 1] + 1.414, f[j - w + 1] + 1.414)
  for (let j = f.length - w - 1; j >= 0; j--)
    if (f[j]) f[j] = min(f[j], f[j + 1] + 1, f[j + w] + 1, f[j + w - 1] + 1.414, f[j + w + 1] + 1.414)
  const seeds = Float32Array.from({ length: 65536 }, () => r() - 0.5)
  const field = (x: number, y: number, l: number) => {
    const u = x / l,
      v = y / l,
      i = floor(u),
      j = floor(v),
      a = u - i,
      b = v - j,
      k = i + j * 256
    return mix(
      mix(seeds[k & 65535], seeds[(k + 1) & 65535], a),
      mix(seeds[(k + 256) & 65535], seeds[(k + 257) & 65535], a),
      b,
    )
  }
  for (let k = 0; k < f.length; k++) {
    const p = k * 4
    if (!a[p + 3]) continue
    const x = k % w,
      y = floor(k / w),
      u = x / d,
      v = y / d
    const rough = field(u, v, 1.35) * 24 + field(u, v, 0.7) * 29 + (r() + r() - 1) * 23
    const swirl = field(u, v, 4.2) * 13 + field(u, v, 14) * 17 + field(u, v, 29) * 16
    const dist = f[k] / d,
      bevel = 1 - sat(dist / 9),
      burn = 1 - sat(dist / 23)
    const normal = (f[k + 1] - f[k - 1] + 1.4 * (f[k + w] - f[k - w])) * 0.31
    const shine = bevel * normal * 60
    const surface = rough + swirl + shine + 12 - (x / w + y / h) * 12
    const crust = (1 - sat(dist / 2.15)) * 36 + burn * 34
    a[p] = 219 + surface * 0.77 - crust
    a[p + 1] = 132 + surface - crust * 1.09
    a[p + 2] = 54 + surface * 0.72 - crust * 0.67
  }
  c.putImageData(im, 0, 0)
}
export function biscuit(
  d: Surface,
  x: number,
  y: number,
  w: number,
  h: number,
  shape: string,
  seed: number,
  decorate?: (c: C) => void,
): Sprite {
  return sprite(d, x, y, w, h, (c) => {
    const cut = c.makePath(shape),
      r = rand(seed)
    const top = sprite(d, x, y, w, h, (t) => {
      path(t, cut, "#aa5d29")
      toast(t, d.scale, seed)
      t.save()
      t.clip(cut)
      for (let i = 0; i < (w * h) / 4; i++) {
        const a = x + r() * w,
          b = y + r() * h,
          q = 0.14 + 0.72 * r() ** 5
        oval(t, a + 0.21, b + 0.44, q * 1.1, q * 1.11, "#ffd98e74")
        oval(t, a, b, q, 0.83 * q, "#7f310f66", r() * 3)
      }
      for (let i = 0; i < (w * h) / 40; i++) {
        const a = x + r() * w,
          b = y + r() * h
        oval(t, a, b, 0.25 + r() * 0.65, 0.2 + r() * 0.58, "#fff0b97c", r() * 3)
      }
      t.restore()
    })
    c.save()
    for (let i = 8; i > 0; i--) {
      c.save()
      c.translate(i * 0.14, i * 0.72)
      path(c, cut, i > 6 ? "#753413" : i > 4 ? "#914113" : "#b45c23")
      c.restore()
    }
    c.restore()
    c.drawImage(top.pic, x, y, w, h)
    decorate?.(c)
  })
}
export function bakedParts(d: Surface) {
  const head = biscuit(
    d,
    -91,
    -81,
    182,
    170,
    "M-83 -6 C-82 -48 -53 -73 -11 -74 Q43 -78 68 -43 C94 -9 85 42 48 59 C17 76 -31 74 -58 52 C-76 37 -85 17 -83 -6Z",
    741,
    (c) => {
      ice(c, "M-68 -29 C-89 22 -48 64 2 61 C53 62 90 21 67 -31", 4.6)
    },
  )
  const torso = biscuit(
    d,
    -88,
    23,
    176,
    150,
    "M-41 31 C-49 63 -56 58 -61 87 Q-66 115 -70 132 C-69 166 68 168 70 132 Q67 88 39 32Z",
    98,
    (c) => ice(c, "M-58 127 Q-4 152 58 127", 5),
  )
  const foot = biscuit(
    d,
    -52,
    -40,
    104,
    133,
    "M-34 0 C-27 -37 26 -37 32 0 L35 45 Q42 82 3 82 C-31 82 -39 68 -35 45Z",
    758,
    (c) => {
      ice(c, "M-25 24 L-26 49 Q-25 75 4 72 Q29 71 25 45 L24 28", 4.4)
      ice(c, "M-26 38 Q-19 27 -12 37 T2 37 T15 37 Q21 30 25 37", 5.6)
      ice(c, "M-25 26 Q-7 21 23 25", 3.9)
    },
  )
  const hand = biscuit(
    d,
    -36,
    -44,
    77,
    88,
    "M-26 -22 Q-6 -44 17 -29 C41 -12 34 24 10 31 Q-16 39 -29 14 Q-37 -2 -26 -22Z",
    85,
    (c) => {
      ice(c, "M-18 -17 C-3 -34 22 -17 21 0 Q19 19 -3 22", 4.4)
      ice(c, "M-15 -21 Q-4 -14 -12 -8 T-11 4 T-11 16 L-7 21", 4.5)
    },
  )
  return { head, torso, hand, foot }
}
