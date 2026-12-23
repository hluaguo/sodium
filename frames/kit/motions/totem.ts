import { clamp, type Motion } from "../shared/frame.ts"
import { at, baked, disc, ground, path, props, random, set, sheet, type Pen } from "../shared/studio.ts"

const length = 7
const tile = (w: number, h: number, draw: (c: Pen) => void) => {
  const [canvas, c] = sheet(w, h)
  draw(c)
  return canvas
}
const laminate = baked(() => {
  const squiggle = tile(240, 240, (c) => {
    ground(c, "#fff")
    c.strokeStyle = "#111"
    c.lineWidth = 6
    c.lineCap = c.lineJoin = "round"
    const r = random(8)
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 6; i++) {
        c.save()
        c.translate(20 + i * 40 + r() * 8 - 4, 20 + j * 40 + r() * 8 - 4)
        c.rotate(r() * 6.3)
        c.beginPath()
        c.moveTo(-13, -4)
        c.bezierCurveTo(-7, -15, 2, 12, 8, -1)
        c.quadraticCurveTo(10, -8, 14, 5)
        c.stroke()
        c.restore()
      }
  })
  const terrazzo = tile(240, 240, (c) => {
    ground(c, "#f4efe3")
    const r = random(4)
    for (let i = 0; i < 95; i++) {
      c.save()
      c.translate(12 + r() * 216, 12 + r() * 216)
      c.rotate(r() * 6)
      c.fillStyle = ["#e2553f", "#2f6fd0", "#f2b632", "#1a1a1a", "#4fb59a"][Math.floor(r() * 5)]
      c.beginPath()
      for (let k = 0; k < 5; k++) c.lineTo(Math.cos(k * 1.26) * (4 + r() * 8), Math.sin(k * 1.26) * (4 + r() * 8))
      c.fill()
      c.restore()
    }
  })
  return { squiggle, terrazzo }
})
const fill = (c: Pen, art: HTMLCanvasElement | string) => (c.fillStyle = typeof art === "string" ? art : c.createPattern(art, "repeat")!)
type Block = [height: number, draw: (c: Pen, h: number) => void]
const blocks = (): Block[] => {
  const { squiggle, terrazzo } = laminate()
  return [
    [96, (c, h) => { fill(c, squiggle); c.fillRect(-260, -h, 520, h) }],
    [148, (c, h) => {
      for (const x of [-200, -67, 67, 200]) {
        c.fillStyle = "#1f8f86"
        c.beginPath()
        c.moveTo(x - 46, 0)
        c.lineTo(x, -h)
        c.lineTo(x + 46, 0)
        c.fill()
      }
    }],
    [58, (c, h) => { fill(c, "#ffcf24"); c.fillRect(-300, -h, 600, h) }],
    [132, (c, h) => {
      for (let i = 0; i < 11; i++) {
        c.fillStyle = i % 2 ? "#fff" : "#111"
        c.fillRect(-165 + i * 30, -h, 30.5, h)
      }
    }],
    [150, (c, h) => {
      fill(c, "#e8463c")
      c.beginPath()
      c.arc(0, -h - 56, 236, 0.24, Math.PI - 0.24)
      c.fill()
    }],
    [46, (c, h) => { fill(c, terrazzo); c.fillRect(-250, -h, 500, h) }],
    [128, (c, h) => { disc(c, 96, -h / 2, h / 2, "#3a63d8"); fill(c, "#111"); c.fillRect(-190, -h, 34, h); c.fillRect(-126, -h, 34, h) }],
  ]
}
const motion: Motion = {
  id: "totem",
  name: "Totem",
  layer: "Motions",
  description: "Laminate patterns and toy shapes dropped into a tall stack. Milan, 1983, and it wobbles on every landing.",
  tags: ["posters", "memphis", "1983", "postmodern", "pattern", "stack", "playful", "colour", "loud", "shapes", "furniture", "terrazzo"],
  duration: length,
  poster: 0.8,
  defaults: props("Seven easy pieces", "New shapes for the living room", "#f6b9c6", "#171717", "#1f8f86"),
  samples: [
    [0.05, "Drop the base"],
    [0.18, "Stand the cones"],
    [0.32, "Lay the shelf"],
    [0.5, "Balance the bowl"],
    [0.8, "Set the ball on top"],
    [0.97, "Hold your breath"],
  ],
  cues: Array.from({ length: 7 }, (_, i) => ({ at: (0.55 + i * 0.62) / length, sound: "drop" as const, pitch: i * 2 - 4, gain: 0.44 })),
  draw(c, t, p) {
    const s = t * length
    ground(c, p.paper)
    c.fillStyle = "#c4e4d6"
    c.fillRect(0, 806, 1600, 94)
    const pile = blocks()
    const wobble = pile.reduce((n, _, i) => {
      const u = s - 0.55 - i * 0.62
      return n + (u > 0 ? Math.exp(-u * 4.4) * Math.sin(u * 19) * 0.007 * (i % 2 ? 1 : -1) : 0)
    }, 0)
    let y = 806
    for (const [i, [h, draw]] of pile.entries()) {
      const u = clamp((s - 0.17 - i * 0.62) / 0.38),
        land = s - 0.55 - i * 0.62,
        squash = land > 0 ? 1 - 0.09 * Math.exp(-land * 13) * Math.cos(land * 26) : 1
      if (u > 0)
        at(c, 1000 + (806 - y) * wobble * 3.2, y - (1 - u * u) * 980, 1, wobble * i, () => {
          c.scale(2 - squash, squash)
          draw(c, h)
        })
      y -= h
    }
    const type = { font: "display", weight: 800, track: -2.4 } as const
    for (const [i, word] of p.title.split(" ").entries()) set(c, word, 84, 176 + i * 82, 84, p.ink, type)
    path(c, Array.from({ length: 60 }, (_, i) => [88 + i * 4.4 * clamp((s - 0.4) / 1.6), 470 + Math.sin(i * 0.62) * 14] as const), p.accent, 9)
    set(c, p.subtitle, 88, 548, 25, p.ink, { font: "display", weight: 500 })
  },
}
export default motion
