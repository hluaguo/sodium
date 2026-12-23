import { pair } from "../shared/pair.ts"
import { clamp, mix, type Motion } from "../shared/frame.ts"
import { baked, ground, measure, set, sheet, soft, type Pen } from "../shared/studio.ts"

const length = 3
const shots = pair(new URL("../assets/photos/dive.webp", import.meta.url), new URL("../assets/photos/stairs.webp", import.meta.url))
const type = { font: "swiss", weight: 800, track: -16 } as const
const plate = baked((title: string, paper: string) => {
  const [canvas, c] = sheet()
  ground(c, paper)
  c.globalCompositeOperation = "destination-out"
  letters(c, title)
  return canvas
})
function letters(c: Pen, title: string) {
  const size = Math.min(620, (1500 / measure(c, title, 100, { ...type, track: -2.6 })) * 100)
  set(c, title, 800, 450 + size * 0.35, size, "#000", { ...type, track: -size * 0.026, align: "center" })
  return size
}
const motion: Motion = {
  id: "through-letter",
  name: "Through the Letter",
  layer: "Transitions",
  description: "A coloured card closes over the shot with your word cut out of it. The camera flies through the middle letter into the next one.",
  tags: ["photographs", "transition", "type", "mask", "zoom", "letters", "bold", "title", "cutout", "launch", "camera"],
  duration: length,
  poster: 0.42,
  media: ["From", "To"],
  prepare: shots.prepare,
  fields: ["title", "paper"],
  defaults: { ...shots.defaults, title: "MOVE", paper: "#f2c230" },
  samples: [
    [0.04, "Hold the first shot"],
    [0.2, "Close the card"],
    [0.4, "Read the word"],
    [0.6, "Start to fly"],
    [0.72, "Pass through the O"],
    [0.95, "Hold the next shot"],
  ],
  cues: [
    { at: 0.08, sound: "press", gain: 0.5, pitch: -8 },
    { at: 0.5, sound: "rise", length: 1, gain: 0.26 },
  ],
  draw(c, t, p) {
    const s = t * length,
      shut = 1 - (1 - clamp((s - 0.25) / 0.4)) ** 4,
      fly = clamp((s - 1.5) / 1.05),
      z = mix(1, 60, fly ** 4) * mix(1.04, 1, soft((s - 0.6) / 0.9))
    if (s < 1.5) shots.from(c, p)
    else {
      shots.from(c, p)
      c.globalAlpha = soft((s - 1.35) / 0.4)
      shots.to(c, p, mix(1.12, 1, soft((s - 1.5) / 1.3)))
      c.globalAlpha = 1
    }
    if (!shut || fly >= 1) return
    const middle = focus(p.title)
    c.save()
    c.translate(800, mix(-450, 450, shut))
    c.scale(z, z)
    c.translate(-mix(800, middle, soft(fly * 1.6)), -450)
    if (z < 1.3) c.drawImage(plate(p.title, p.paper), 0, 0)
    else {
      const [canvas, g] = big()
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.globalCompositeOperation = "source-over"
      ground(g, p.paper)
      g.globalCompositeOperation = "destination-out"
      g.translate(800, 450)
      g.scale(z, z)
      g.translate(-mix(800, middle, soft(fly * 1.6)), -450)
      letters(g, p.title)
      c.restore()
      c.save()
      c.drawImage(canvas, 0, 0)
    }
    c.restore()
  },
}
const big = baked(() => sheet())
const focus = baked((title: string) => {
  const [, c] = sheet(),
    data = (letters(c, title), c.getImageData(0, 0, 1600, 900).data)
  let best = 800,
    score = -Infinity
  for (let x = 200; x < 1400; x += 4) {
    let run = 0
    while (run < 200 && data[(450 * 1600 + x + run) * 4 + 3] > 128 && data[(450 * 1600 + x - run) * 4 + 3] > 128) run++
    const value = Math.min(run, 60) - Math.abs(x - 800) * 0.05
    if (value > score) [best, score] = [x, value]
  }
  return best
})
export default motion
