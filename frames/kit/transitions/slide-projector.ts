import { pair } from "../shared/pair.ts"
import { clamp, mix, type Motion } from "../shared/frame.ts"
import { baked, disc, ground, hash, random, sheet, soft } from "../shared/studio.ts"

const length = 2.4
const shots = pair(new URL("../assets/photos/groyne.webp", import.meta.url), new URL("../assets/photos/poppies.webp", import.meta.url))
const dust = baked(() => {
  const [canvas, c] = sheet(),
    r = random(14)
  for (let i = 0; i < 60; i++) {
    c.globalAlpha = 0.1 + 0.3 * r()
    disc(c, r() * 1600, r() * 900, 0.8 + 2.6 * r() ** 3, "#fff")
  }
  return canvas
})
const motion: Motion = {
  id: "slide-projector",
  name: "Slide Projector",
  layer: "Transitions",
  description: "The carousel clicks. One slide drops, the wall goes black for a blink, and the next falls in slightly out of focus.",
  tags: ["photographs", "transition", "slide", "projector", "carousel", "1960s", "family", "nostalgia", "click", "focus", "analog"],
  duration: length,
  poster: 0.26,
  media: ["From", "To"],
  prepare: shots.prepare,
  fields: ["paper"],
  defaults: { ...shots.defaults, paper: "#0b0908" },
  samples: [
    [0.05, "Show the first slide"],
    [0.26, "Push it up"],
    [0.38, "Go black"],
    [0.46, "Drop the next one"],
    [0.6, "Find the focus"],
    [0.95, "Hold the slide"],
  ],
  cues: [
    { at: 0.18, sound: "latch", gain: 0.6, pitch: -6 },
    { at: 0.4, sound: "drop", gain: 0.5 },
    { at: 0.44, sound: "motor", length: 1, gain: 0.08 },
  ],
  draw(c, t, p) {
    const s = t * length,
      up = clamp((s - 0.5) / 0.22) ** 2,
      down = 1 - (1 - clamp((s - 0.92) / 0.2)) ** 2,
      settle = s > 1.12 ? Math.exp(-(s - 1.12) * 9) * Math.sin((s - 1.12) * 40) * 7 : 0,
      blur = s > 0.9 ? 9 * (1 - soft((s - 1.2) / 0.5)) : 0,
      frame = (y: number, draw: () => void) => {
        c.save()
        c.beginPath()
        c.roundRect(0, y, 1600, 900, 26)
        c.clip()
        c.translate(0, y)
        draw()
        const g = c.createRadialGradient(800, 430, 330, 800, 450, 980)
        g.addColorStop(0, "#ffedc910")
        g.addColorStop(1, "#1a080088")
        ground(c, g)
        c.drawImage(dust(), 0, 0)
        c.restore()
      }
    ground(c, p.paper)
    if (up < 1) frame(-960 * up, () => shots.from(c, p))
    if (down > 0)
      frame(-960 * (1 - down) + settle, () => {
        if (blur > 0.1) c.filter = `blur(${(blur * c.canvas.width) / 1600}px) brightness(${mix(1.25, 1, soft((s - 1) / 0.6))})`
        shots.to(c, p, 1 + blur * 0.004)
        c.filter = "none"
      })
    c.fillStyle = `rgb(255 240 210 / ${0.03 * hash(Math.floor(s * 24), 3)})`
    c.fillRect(0, 0, 1600, 900)
  },
}
export default motion
