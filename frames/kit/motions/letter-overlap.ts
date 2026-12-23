import { clamp, mix, type Motion } from "../shared/frame.ts"
import { ground, measure, multiply, props, set, soft, step } from "../shared/studio.ts"

const length = 8
const colors = ["#00a3d9", "#ffd400", "#ef3e6d", "#3fae49"]
const type = { font: "swiss", weight: 700 } as const
const motion: Motion = {
  id: "letter-overlap",
  name: "Letter Overlap",
  layer: "Motions",
  description: "Four transparent letters slide over each other and make new colours where they cross. Lowercase, cropped and very large.",
  tags: ["posters", "swiss", "1960", "overprint", "transparent", "colour", "letters", "poster", "loud", "big type", "geometric", "multiply"],
  duration: length,
  poster: 0.55,
  timing: { fps: 60, marks: { slide: 0.2, lock: 3.2, part: 6 } },
  fields: ["title", "subtitle", "paper", "ink"],
  defaults: props("form", "Spring term lectures, Wednesdays at six", "#f6f6f2", "#14213c", "#ef3e6d"),
  samples: [
    [0.03, "Start with white paper"],
    [0.16, "Slide in the letters"],
    [0.3, "Cross two colours"],
    [0.55, "Read the word"],
    [0.84, "Pull it apart"],
    [0.96, "Leave the colour"],
  ],
  cues: [0.03, 0.09, 0.15, 0.21].map((at, i) => ({ at, sound: "organ" as const, note: [48, 55, 60, 64][i], length: 3.4, gain: 0.16, room: 0.5 })),
  draw(c, t, p) {
    const s = t * length,
      letters = [...p.title].slice(0, 6),
      natural = letters.map((letter) => measure(c, letter, 100, type)),
      size = Math.min(980, (1600 / natural.reduce((a, b) => a + b, 0)) * 100 * 1.24)
    ground(c, p.paper)
    const lap = 0.21,
      total = (natural.reduce((a, b) => a + b, 0) * size * (1 - lap)) / 100
    let x = 800 - total / 2 - size * 0.03
    multiply(c, () => {
      for (const [i, letter] of letters.entries()) {
        const u = 1 - (1 - clamp((s - 0.2 - i * 0.45) / 1.7)) ** 4,
          away = soft((s - 6 - i * 0.12) / 2.6),
          side = [-1, 1, -1, 1, -1, 1][i],
          y = 450 + size * 0.27 + side * mix(1150, 0, u) + side * away * -230,
          drift = Math.sin(s * 0.7 + i * 1.7) * 16 * (1 - away)
        set(c, letter, x + drift + away * (i - (letters.length - 1) / 2) * -90, y, size, colors[i % 4], type)
        x += (natural[i] * size * (1 - lap)) / 100
      }
    })
    c.globalAlpha = step(s, 2.8, 3.4)
    set(c, p.subtitle, 46, 858, 25, p.ink, { font: "swiss", weight: 600, track: -0.4 })
    c.globalAlpha = 1
  },
}
export default motion
