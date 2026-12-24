import { TAU, clamp, cover, mix, type Motion } from "../shared/frame.ts"
import { alpha, at, baked, clipped, disc, fbm, ground, path, pixels, props, rule, set, soft, step, type Pen } from "../shared/studio.ts"

const frames = 80
const profile = [[0.34, -1], [0.4, -0.97], [0.58, -0.72], [0.72, -0.4], [0.74, -0.12], [0.62, 0.18], [0.42, 0.4], [0.27, 0.58], [0.24, 0.72], [0.3, 0.86], [0.42, 0.98]] as const
const radius = (y: number) => {
  let i = profile.findIndex(([, v]) => v > y) - 1
  if (i < 0) i = y < 0 ? 0 : profile.length - 2
  const point = (k: number) => profile[Math.max(0, Math.min(profile.length - 1, k))],
    [a, b, d, e] = [point(i - 1), point(i), point(i + 1), point(i + 2)],
    u = clamp((y - b[1]) / (d[1] - b[1]))
  return 0.5 * (2 * b[0] + (d[0] - a[0]) * u + (2 * a[0] - 5 * b[0] + 4 * d[0] - e[0]) * u * u + (3 * b[0] - a[0] - 3 * d[0] + e[0]) * u ** 3)
}
const K = 190
const outline = (side: number, upto = 1) => Array.from({ length: Math.max(2, Math.ceil(110 * upto)) }, (_, i) => [side * radius(-1 + (2 * i) / 109) * K, (1 - (2 * i) / 109) * K] as const)
const plate: [number, number, number, number] = [650, 245, 300, 405]
const vase = baked((color: string) => {
  const red = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16))
  return pixels(0.6, (px, py) => {
    const x = (px - 800) / 190,
      y = (450 - py) / 190
    const lip = Math.hypot(x / 0.42, (y - 0.98) / 0.075)
    const inside = lip < 1
    if ((y < -1.03 || y > 0.98) && !inside) return [0, 0, 0, 0]
    const r = radius(clamp(y, -1, 0.98)),
      q = x / r,
      edge = clamp((1 - Math.abs(q)) * r * 95)
    if (!inside && Math.abs(q) > 1) return [0, 0, 0, 0]
    if (inside) return [...red.map((v) => v * (lip > 0.88 ? 0.92 : 0.2 + 0.24 * (0.98 - y + 0.075) * 6)), 255 * clamp((1 - lip) * 20)]
    const flute = Math.asin(clamp(q, -1, 1)) * 14,
      groove = 0.5 + 0.5 * Math.cos(flute),
      n = q + Math.sin(flute) * 0.17,
      light = 0.28 + 0.82 * clamp(1 - Math.abs(n + 0.42) * 0.92) ** 1.3,
      shine = Math.exp(-(((n + 0.5) / 0.06) ** 2)) * 0.62 + Math.exp(-(((n - 0.78) / 0.05) ** 2)) * 0.2,
      pool = 0.86 + 0.24 * fbm(x * 5, y * 9),
      bare = clamp((-0.86 - y + 0.03 * fbm(x * 9, 2)) * 40)
    return [...red.map((v, i) => mix(v * light * (0.8 + 0.2 * groove) * pool + 235 * shine, [186, 142, 104][i] * light, bare)), 255 * edge]
  }, plate)
})
const drawings = [
  (c: Pen, u: number, ink: string, accent: string) => {
    c.setLineDash([9, 7])
    rule(c, 0, -K * 1.2, 0, K * 1.2, ink + "70", 1.2)
    c.setLineDash([])
    const line = outline(1, Math.max(0.02, soft(u * 1.15)))
    path(c, line, ink, 2.4)
    for (const [r, y] of profile) if ((1 + y) / 2 <= soft(u * 1.15)) disc(c, r * K, -y * K, 4.4, accent)
  },
  (c: Pen, u: number, ink: string) => {
    const turn = u * 5.2,
      sweep = Math.min(TAU, 0.4 + soft(u * 1.3) * TAU)
    c.strokeStyle = ink
    c.lineWidth = 1.1
    for (let i = 0; i <= 18; i++) {
      const y = -1 + (1.98 * i) / 18,
        r = radius(y) * K
      c.globalAlpha = 0.55
      c.beginPath()
      c.ellipse(0, -y * K, r, r * 0.17, 0, turn, turn + sweep)
      c.stroke()
    }
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU
      if (a > sweep) break
      const cos = Math.cos(a + turn),
        sin = Math.sin(a + turn)
      c.globalAlpha = sin > 0 ? 0.8 : 0.2
      path(c, Array.from({ length: 34 }, (_, k) => { const y = -1 + (1.98 * k) / 33, r = radius(y) * K; return [cos * r, -y * K + sin * r * 0.17] as const }), ink, 1.1)
    }
    c.globalAlpha = 1
  },
  (c: Pen, u: number, ink: string, accent: string) => {
    c.save()
    c.scale(1, 0.13)
    const g = c.createRadialGradient(0, (K * 1.02) / 0.13, 8, 0, (K * 1.02) / 0.13, 210)
    g.addColorStop(0, "#0007")
    g.addColorStop(1, "#0000")
    disc(c, 0, (K * 1.02) / 0.13, 210, g)
    c.restore()
    const level = mix(-1.1, 1.1, soft(u * 1.5))
    drawings[1](c, 1, ink, accent)
    c.save()
    c.beginPath()
    c.rect(-400, -level * K, 800, 800)
    c.clip()
    c.drawImage(vase(accent), plate[0] - 800, plate[1] - 450, plate[2], plate[3])
    c.restore()
  },
]
const motion: Motion = {
  id: "verb-director",
  name: "Verb Director",
  layer: "Motions",
  description: "Three words, three takes. A drawn profile becomes a turning mesh, then a glazed vase. Supply three clips of your own workflow.",
  tags: ["software", "workflow", "steps", "3D", "cad", "ceramic", "product demo", "three takes", "small", "craft", "quiet"],
  timing: { fps: 24, marks: { lead: "33f", revolve: "40f", roll: "53f", glaze: "60f" }, windows: { Trace: [0, "revolve"], Revolve: ["revolve", "glaze"], Glaze: ["glaze", "end"] } },
  media: ["Trace", "Revolve", "Glaze"],
  duration: frames / 24,
  poster: 74 / frames,
  defaults: props("Trace / Revolve / Glaze", "Vase 04", "#e8e6df", "#25282a", "#2f6b57"),
  samples: [
    [0.025, "Start the profile"],
    [0.35, "Finish the line"],
    [0.476, "Pick the next verb"],
    [0.58, "Sweep the mesh"],
    [0.718, "Close the turn"],
    [0.94, "Glaze the vase"],
  ],
  cues: [
    { at: 0.02, sound: "brush", gain: 0.2, length: 1 },
    { at: 0.5, sound: "latch", gain: 0.3 },
    { at: 0.75, sound: "glass", gain: 0.3, pitch: -7 },
  ],
  draw(c, t, p) {
    const f = t * frames,
      index = f < 40 ? 0 : f < 60 ? 1 : 2,
      starts = [0, 40, 60, 80],
      u = clamp((f - starts[index]) / (starts[index + 1] - starts[index])),
      names = p.title.split("/").map((name) => name.trim()),
      picked = step(f, 33, 40) + step(f, 53, 60),
      image = p.images?.[index]
    ground(c, p.paper)
    if (image) clipped(c, 640, 180, 832, 468, 6, () => cover(c, image, 640, 180, 832, 468))
    else at(c, 940, 440, 1, 0, () => drawings[index](c, u, p.ink, p.accent))
    const type = { font: "book", weight: 500 } as const
    for (const [i, name] of names.entries()) {
      const near = clamp(1 - Math.abs(i - picked))
      alpha(c, mix(0.34, 1, near), () => set(c, name, 236 + 22 * near, 420 + i * 44, 32, p.ink, type))
    }
    disc(c, 240, 410 + picked * 44, 5, p.accent)
    set(c, p.subtitle, 236, 700, 21, p.ink, { ...type, italic: true })
  },
}
export default motion
