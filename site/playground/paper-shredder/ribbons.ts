import { type C, W, H, CX, EXIT, PH, PW, TAU, cos, sin, min, max, ease, clamp, rng } from "./paint.ts"
const N = 18,
  width = PW / N
const r = rng(1271)
const rows = Array.from({ length: N }, (_, i) => ({
  i,
  k: (i + 0.5 - N * 0.5) / (N * 0.5),
  a: r() * TAU,
  b: r() * TAU,
  c: r() * TAU,
  side: r() - 0.5,
  curl: r() * 0.6 + 0.5,
  depth: r(),
  release: r() * 0.125,
  flip: (r() > 0.5 ? 1 : -1) * (0.56 + r() * 0.86),
  drift: 260 * (r() - 0.5),
})).sort((a, b) => a.depth - b.depth)
const chips = Array.from({ length: 52 }, () => ({
  x: CX + (r() - 0.5) * PW,
  dx: (r() - 0.5) * 510,
  dy: 90 + r() * 248,
  start: 0.14 + r() * 0.91,
  w: r() * 6 + 1.2,
  h: r() * 10 + 3,
  spin: (r() - 0.5) * 39,
  col: r() > 0.92 ? "#ff6327" : "#fdfbf1",
}))
type Pt = { x: number; y: number; u: number; v: number; z: number; fold: number }
export function cutters(shadow: C) {
  return (c: C, pic: HTMLCanvasElement, progress: number, t: number, drive: number) => {
    if (progress <= 0.026 || progress > 1.94) return
    const moving = clamp(drive)
    const len = min(PH, max(0, progress * PH - 7 + 7 * ease(progress)))
    const bands = rows.map((s) => {
      const age = max(0, progress - 1 - s.release)
      const fall = 880 * age * age + (s.depth * 60 + 38) * age
      const spread = 1 - expNeg(age * 3),
        slip = age * 2.4
      const sampleCount = max(1, Math.ceil(len / 5.1))
      let x = CX + width * (s.i + 0.5 - N / 2) + age * (s.drift + 155 * s.k)
      let y = EXIT - 4 + fall
      const pts: Pt[] = []
      for (let j = 0; j <= sampleCount; j++) {
        const dist = (j * len) / sampleCount
        const f = 1 - expNeg(dist / 39),
          l = dist - len
        const torque = f * (0.078 * sin(t * 11 + s.b + dist * 0.025) + 0.025 * sin(41 * t + s.a)) * moving
        const pitch =
          f * (s.k * 0.27 + s.side * 0.55 + s.curl * 0.48 * sin(s.a + l * 0.041 + slip) + torque) +
          spread * (s.flip * 0.88 + sin(s.b + slip * 2) * 0.35)
        const depth =
          f * (0.48 + 0.56 * s.depth) * sin(l * 0.031 + s.b + age * 3) + spread * 0.8 * cos(s.a + dist * 0.018)
        const spin = (0.36 + s.depth * 0.49) * sin(l * 0.043 + s.c + age * 7) * f + s.flip * (age * 7 + f * f * 0.68)
        const wid = width * (0.97 - 0.08 * f) * cos(spin) * (1 + age * 0.18)
        if (j) {
          x += (sin(pitch) * cos(depth) * len) / sampleCount
          y += (cos(pitch) * cos(depth) * len) / sampleCount
        }
        const light = clamp(
          0.15 + 0.22 * sin(spin) + 0.23 * sin(depth) + 0.12 * cos(dist * 0.042 + s.b) - 0.12 * cos(spin),
        )
        pts.push({ x, y, u: cos(pitch) * wid, v: -sin(pitch) * wid, z: dist, fold: light })
      }
      return { s, pts }
    })
    shadow.clearRect(0, 0, W, H)
    shadow.save()
    shadow.translate(4, 10)
    shadow.fillStyle = "#29231b"
    shadow.globalAlpha = 0.17
    for (const { pts } of bands) {
      shadow.beginPath()
      for (const p of pts) shadow.lineTo(p.x - p.u / 2, p.y - p.v / 2)
      for (let i = pts.length - 1; i >= 0; i--) {
        const p = pts[i]
        shadow.lineTo(p.x + p.u / 2, p.y + p.v / 2)
      }
      shadow.closePath()
      shadow.fill()
    }
    shadow.restore()
    c.save()
    c.beginPath()
    c.rect(0, EXIT - 5, W, H - EXIT + 5)
    c.clip()
    c.filter = "blur(4px)"
    c.drawImage(
      shadow.canvas,
      0,
      EXIT * 0.75 - 5,
      W * 0.75,
      (H - EXIT) * 0.75 + 5,
      0,
      EXIT - 6.66667,
      W,
      H - EXIT + 6.66667,
    )
    c.restore()
    for (const { s, pts } of bands) {
      for (let j = 0; j < pts.length - 1; j++) {
        const a = pts[j],
          b = pts[j + 1]
        if (a.y > H + 29 && b.y > H + 29) continue
        const x1 = a.x - a.u * 0.5,
          y1 = a.y - a.v * 0.5,
          x2 = b.x - b.u * 0.5,
          y2 = b.y - b.v * 0.5
        const u = (a.u + b.u) * 0.5,
          v = (a.v + b.v) * 0.5
        c.save()
        c.transform(u, v, (b.x - a.x) * 1.081, (b.y - a.y) * 1.081, a.x - u / 2, a.y - v / 2)
        if (u > 0) {
          const d = pic.height / PH
          c.drawImage(
            pic,
            (s.i * pic.width) / N,
            (PH - len + a.z) * d,
            pic.width / N,
            (b.z - a.z + 0.2) * d,
            0,
            0,
            1,
            1,
          )
          if (a.fold > 0.002) {
            c.globalAlpha = a.fold * 0.71
            c.fillStyle = "#4b4136"
            c.fillRect(0, 0, 1, 1)
          }
        } else {
          c.fillStyle = "#f6f5ee"
          c.fillRect(0, 0, 1, 1)
          c.fillStyle = "#584e42"
          c.globalAlpha = 0.04 + a.fold * 0.42
          c.fillRect(0, 0, 1, 1)
        }
        c.restore()
        c.beginPath()
        c.moveTo(x1, y1)
        c.lineTo(x2, y2)
        c.strokeStyle = "#fffef3ad"
        c.lineWidth = 0.48
        c.stroke()
        c.beginPath()
        c.moveTo(x1 + a.u, y1 + a.v)
        c.lineTo(x2 + b.u, y2 + b.v)
        c.strokeStyle = "#5f5a553e"
        c.lineWidth = 0.43
        c.stroke()
      }
    }
    for (const q of chips) {
      const a = progress - q.start
      if (a < 0 || a > 0.84) continue
      const y = EXIT - 4 + q.dy * a + 454 * a * a
      if (y > H + 14) continue
      c.save()
      c.translate(q.x + q.dx * (a - 0.47 * a * a), y)
      c.rotate(q.spin * a)
      c.scale(cos(q.x + a * 14), 1)
      c.fillStyle = q.col
      c.fillRect(-q.w / 2, -q.h / 2, q.w, q.h)
      c.restore()
    }
  }
}
function expNeg(n: number) {
  return Math.exp(-n)
}
