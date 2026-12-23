import { clamp, mix, type Motion } from "../shared/frame.ts"
import { baked, hash, props, set, sheet } from "../shared/studio.ts"

const length = 8
const [w, h] = [320, 180]
const hero = ["....1111....", "...111111...", "...133331...", "...323323...", "...333333...", "....3333....", "...222222...", "..32222223..", "..32222223..", "...222222...", "...44..44...", "...44..44..."]
const step2 = ["...444.44...", "...4....44.."]
const colors: Record<string, string> = { "1": "#8c2f39", "2": "#3f7cac", "3": "#f2c29b", "4": "#3a2b2b" }
const land = baked(() => {
  const [canvas, c] = sheet(640, h),
    px = (x: number, y: number, a: number, b: number, color: string) => {
      c.fillStyle = color
      c.fillRect(x, y, a, b)
    }
  for (let x = 0; x < 640; x++) {
    const near = Math.round(104 + 13 * Math.sin((x / 640) * Math.PI * 6) + 6 * Math.sin((x / 640) * Math.PI * 14))
    px(x, near, 1, h, "#5fa777")
    if (hash(x, 1) > 0.5) px(x, near + 3 + Math.floor(hash(x, 3) * 18), 2, 1, "#4b8f66")
  }
  for (let i = 0; i < 40; i++) {
    const x = i * 16
    px(x, 148, 16, 5, "#7bc950")
    px(x, 153, 16, 27, "#a8693f")
    for (let k = 0; k < 5; k++) px(x + Math.floor(hash(i, k) * 14), 155 + Math.floor(hash(k, i) * 22), 3, 2, "#8a5231")
    px(x + Math.floor(hash(i, 8) * 12), 146, 2, 2, "#7bc950")
  }
  for (const x of [66, 236, 402, 548]) {
    px(x + 7, 120, 5, 28, "#8a5231")
    for (const [a, b, d] of [[0, 104, 19], [-4, 109, 27], [2, 99, 15]]) px(x + a, b, d, 12, "#2f7d4f")
    px(x + 1, 106, 5, 3, "#4fa56d")
  }
  return canvas
})
const motion: Motion = {
  id: "pixel-quest",
  name: "Pixel Quest",
  layer: "Sequences",
  description: "Sixteen-bit countryside at 320 by 180. Our traveller walks in, jumps for a coin and gets the message.",
  tags: ["old screens", "pixel art", "1991", "game", "16-bit", "sprite", "retro", "walk", "console", "dialogue", "message", "cute"],
  duration: length,
  poster: 0.85,
  timing: { fps: 60, marks: { jump: 2.4, coin: 2.8, talk: 4 } },
  defaults: props("Version 2 is out!", "Go and tell the village.", "#9ad4e8", "#1d2440", "#ffd23f"),
  samples: [
    [0.03, "Enter from the left"],
    [0.2, "Walk past the trees"],
    [0.35, "Jump for the coin"],
    [0.48, "Land again"],
    [0.62, "Open the message"],
    [0.95, "Read it all"],
  ],
  cues: [
    { at: 0.3, sound: "arcade", note: 64, gain: 0.2 },
    { at: 0.35, sound: "arcade", note: 76, gain: 0.24 },
    { at: 0.365, sound: "arcade", note: 83, gain: 0.24 },
    ...Array.from({ length: 16 }, (_, i) => ({ at: 0.52 + i * 0.02, sound: "arcade" as const, note: 67, gain: 0.07, length: 0.03 })),
  ],
  draw(c, t, p) {
    const s = Math.floor(t * length * 30) / 30,
      [canvas, g] = stage()
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.fillStyle = p.paper
    g.fillRect(0, 0, w, h)
    const walk = clamp(s / 3.6),
      camera = Math.round(walk * 120)
    g.fillStyle = "#c6e9f2"
    g.fillRect(0, 74, w, 60)
    for (let i = 0; i < 4; i++) {
      const x = Math.round(((i * 97 + 30 - s * 4 - camera * 0.2) % 380) + 380) % 380 - 40,
        y = 16 + (i % 3) * 15
      g.fillStyle = "#fff"
      g.fillRect(x, y + 5, 40, 7)
      g.fillRect(x + 7, y, 22, 12)
    }
    g.drawImage(land(), -camera, 0)
    const x = Math.round(mix(-14, 150, walk)),
      j = clamp((s - 2.4) / 0.8),
      up = Math.round(4 * j * (1 - j) * 42),
      moving = s < 3.6 && !up
    const rows = moving && Math.floor(s * 8) % 2 ? [...hero.slice(0, 10), ...step2] : hero
    for (const [r, row] of rows.entries())
      for (const [k, cell] of [...row].entries())
        if (colors[cell]) {
          g.fillStyle = colors[cell]
          g.fillRect(x + k * 2, 124 + r * 2 - up, 2, 2)
        }
    if (s < 2.8) {
      const turn = Math.abs(Math.cos(s * 5)),
        cw = Math.max(2, Math.round(10 * turn))
      g.fillStyle = "#b07a12"
      g.fillRect(268 - camera - Math.round(cw / 2) + 1, 79, cw, 12)
      g.fillStyle = p.accent
      g.fillRect(268 - camera - Math.round(cw / 2), 78, cw, 12)
    } else if (s < 3.3) {
      g.fillStyle = "#fff"
      const r = Math.round((s - 2.8) * 40)
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1.4], [0, 1.4]]) g.fillRect(148 + a * r + 18, 84 + b * r, 2, 2)
    }
    c.imageSmoothingEnabled = false
    c.drawImage(canvas, 0, 0, 1600, 900)
    c.imageSmoothingEnabled = true
    if (s < 4) return
    const open = Math.round(clamp((s - 4) / 0.2) * 5) / 5
    c.fillStyle = "#fff"
    c.fillRect(100, 60 + 95 * (1 - open), 1400, 190 * open)
    c.fillStyle = p.ink
    c.fillRect(110, 70 + 85 * (1 - open), 1380, 170 * open)
    if (open < 1) return
    const n = Math.floor((s - 4.2) * 17),
      type = { font: "pixel" } as const
    set(c, p.title.slice(0, Math.max(0, n)), 150, 140, 40, p.accent, type)
    set(c, p.subtitle.slice(0, Math.max(0, n - p.title.length)), 150, 205, 40, "#fff", type)
    if (n > p.title.length + p.subtitle.length && Math.floor(s * 3) % 2) {
      c.fillStyle = "#fff"
      for (let i = 0; i < 3; i++) c.fillRect(1432 + i * 5, 205 + i * 5, 30 - i * 10, 5)
    }
  },
}
const stage = baked(() => sheet(w, h))
export default motion
