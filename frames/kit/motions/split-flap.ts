import { clamp, type Motion } from "../shared/frame.ts"
import { baked, ground, hash, pill, props, set, sheet } from "../shared/studio.ts"

const length = 9
const drum = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.:-"
const W = 49,
  H = 80,
  cols = 30,
  X = (1600 - cols * (W + 3)) / 2 + 1.5
const flaps = baked((ink: string, accent: string) => {
  const make = (color: string) =>
    [...drum].map((letter) => {
      const [canvas, c] = sheet(W * 2, H * 2)
      c.scale(2, 2)
      const g = c.createLinearGradient(0, 0, 0, H)
      for (const [at, tone] of [[0, "#2a2b2c"], [0.49, "#232425"], [0.5, "#1c1d1e"], [1, "#262728"]] as const) g.addColorStop(at, tone)
      pill(c, 0, 0, W, H, 5, g)
      set(c, letter, W / 2, 61, 60, color, { font: "swiss", weight: 600, align: "center" })
      return canvas
    })
  return [make(ink), make(accent)]
})
const board = (title: string, subtitle: string) => [
  ["07:12  VENICE         4  ON TIME", 0], ["07:26  LYON          11  ON TIME", 0], ["07:40  ZURICH         2  BOARDING", 1],
  ["", 0], [title, 1], [subtitle, 0], ["", 0], ["08:05  MILAN          7  DELAYED", 0], ["08:20  BASEL          1  ON TIME", 0],
] as const
const motion: Motion = {
  id: "split-flap",
  name: "Split Flap",
  layer: "Motions",
  description: "A station departure board wall to wall. Hundreds of flaps clatter round the alphabet and stop on your message.",
  tags: ["old screens", "1974", "departure board", "station", "travel", "mechanical", "type", "loud", "announcement", "flip", "information", "retro"],
  duration: length,
  poster: 0.92,
  defaults: props("VERSION 4 NOW ARRIVING", "PLATFORM 9   ALL ABOARD", "#101112", "#f2efe6", "#ffcb2e"),
  samples: [
    [0.03, "Start with blanks"],
    [0.14, "Spin the first row"],
    [0.3, "Settle the times"],
    [0.5, "Turn your message"],
    [0.72, "Stop the last letter"],
    [0.95, "Read the board"],
  ],
  cues: Array.from({ length: 34 }, (_, i) => ({ at: 0.05 + i * 0.02, sound: "tick" as const, gain: 0.24, pitch: (i % 7) - 5, pan: (i % 5) * 0.3 - 0.6 })),
  draw(c, t, p) {
    const s = t * length,
      art = flaps(p.ink, p.accent)
    ground(c, p.paper)
    for (const [row, [raw, tone]] of board(p.title.toUpperCase(), p.subtitle.toUpperCase()).entries()) {
      const text = raw.replace(/ {2,}/g, (gap) => " ".repeat(Math.max(1, gap.length - 1))).padEnd(cols).slice(0, cols),
        y = 22 + row * 96
      for (let i = 0; i < cols; i++) {
        const goal = Math.max(0, drum.indexOf(text[i])),
          start = 0.4 + row * 0.35 + i * 0.045 + hash(i, row) * 0.3,
          turns = goal ? goal : hash(i, row + 9) > 0.7 ? drum.length : 0,
          at = clamp((s - start) * 17, 0, turns),
          low = Math.floor(at) % drum.length,
          next = (low + 1) % drum.length,
          u = at % 1,
          x = X + i * (W + 3)
        const face = art[tone],
          half = (index: number, bottom: boolean, k = 1) => {
            const h = (H / 2) * k
            c.drawImage(face[index], 0, bottom ? H : 0, W * 2, H, x, bottom ? y + H / 2 : y + H / 2 - h, W, h)
          }
        half(u ? next : low, false)
        half(low, true)
        if (u) {
          const k = Math.cos(u * Math.PI)
          if (k > 0) half(low, false, k)
          else half(next, true, -k)
        }
        c.fillStyle = p.paper
        c.fillRect(x, y + H / 2 - 0.9, W, 1.8)
      }
    }
  },
}
export default motion
