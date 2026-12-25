import { artwork } from "../shared/artwork.ts"
import { TAU, clamp, cover, piece } from "../shared/frame.ts"
import { alpha, clipped, disc, fitted, ground, pill, props, rule, set, shade, soft, step, wrapped, type Pen } from "../shared/studio.ts"

const length = 7
const photos = artwork({ groyne: new URL("../assets/photos/groyne.webp", import.meta.url) })
function app(c: Pen, s: number, w: number, h: number) {
  const type = { font: "quiet", weight: 600 } as const,
    ink = "#201c26"
  c.fillStyle = "#f7f4fb"
  c.fillRect(0, 0, w, h)
  const scroll = 150 * soft((s - 3.4) / 1.4)
  c.save()
  c.translate(0, -scroll)
  if (photos.images.groyne) clipped(c, 0, 0, w, 250, 0, () => cover(c, photos.images.groyne, -90, 0, w + 180, 250))
  set(c, "Swim diary", 22, 214, 30, "#fff", { ...type, weight: 700, track: -0.6 })
  set(c, "38 mornings this year", 22, 236, 14, "#fff", { ...type, weight: 500 })
  for (const [i, [day, place, cold]] of [["Mon", "East groyne", "9.1°"], ["Tue", "Harbour steps", "9.4°"], ["Thu", "East groyne", "8.8°"], ["Fri", "Long beach", "8.9°"], ["Sun", "Harbour steps", "8.6°"], ["Mon", "East groyne", "8.4°"], ["Wed", "Long beach", "8.7°"]].entries()) {
    const u = 1 - (1 - clamp((s - 0.9 - i * 0.12) / 0.7)) ** 4,
      y = 298 + i * 62 + 40 * (1 - u)
    alpha(c, u, () => {
      set(c, day, 22, y, 15, "#857d90", { ...type, weight: 500 })
      set(c, place, 72, y, 17, ink, type)
      set(c, cold, w - 22, y, 17, "#3a57c4", { ...type, align: "right" })
      rule(c, 22, y + 24, w - 22, y + 24, "#201c2616", 1)
    })
  }
  c.restore()
  const tap = step(s, 2.5, 2.6) - step(s, 2.7, 2.9),
    more = step(s, 2.6, 2.9)
  shade(c, "#3a57c450", 16, 6, () => pill(c, 22, h - 84, w - 44, 54, 27, "#3a57c4"))
  alpha(c, 1 - more, () => set(c, "Log a swim", w / 2, h - 51, 18, "#fff", { ...type, align: "center" }))
  alpha(c, more, () => set(c, "Logged. 39 mornings", w / 2, h - 51, 18, "#fff", { ...type, align: "center" }))
  alpha(c, tap * 0.4, () => disc(c, w / 2, h - 57, 30, "#fff"))
}
const motion = piece({
  id: "phone-screen",
  name: "Phone Screen",
  layer: "Motions",
  description: "Your screen recording in a plain phone. It rises, turns to face you and stays still while the app does the talking.",
  tags: ["software", "phone", "app", "device", "mockup", "screen recording", "mobile", "modern", "product demo", "screenshot", "launch", "medium"],
  duration: length,
  poster: 0.62,
  timing: { fps: 60, marks: { rise: 0.1, tap: 2.5, scroll: 3.4 } },
  media: ["Phone recording"],
  prepare: photos.prepare,
  defaults: props("Swim diary", "Out today for iPhone and Android", "#c9b8ec", "#241b38", "#241b38"),
  samples: [
    [0.04, "Bring up the phone"],
    [0.16, "Face the camera"],
    [0.28, "Fill the list"],
    [0.4, "Tap once"],
    [0.62, "Scroll the page"],
    [0.95, "Hold the screen"],
  ],
  cues: [
    { at: 0.02, sound: "sweep", gain: 0.14, length: 0.8 },
    { at: 0.36, sound: "press", gain: 0.4 },
    { at: 0.38, sound: "marimba", note: 76, gain: 0.2 },
  ],
  draw(c, t, p) {
    const s = t * length,
      u = 1 - (1 - clamp((s - 0.1) / 1.2)) ** 4,
      w = 340,
      h = 720,
      image = p.images?.[0],
      span = p.span ?? 1600,
      narrow = span < 1200,
      caption = { font: "quiet", weight: 600, track: -1 } as const,
      room = narrow ? span - 64 : 440,
      lines = p.title ? wrapped(c, p.title, 40, room, caption) : [],
      notes = p.subtitle ? wrapped(c, p.subtitle, 21, room, { font: "quiet" }) : [],
      head = lines.length * 46 + notes.length * 28,
      k = narrow && head ? (900 - 104 - head) / 742 : 1
    ground(c, p.paper)
    c.save()
    c.translate(800, (narrow && head ? 852 - 371 * k : 450) + 860 * (1 - u))
    c.scale(k, k)
    const turn = 0.5 * (1 - u)
    c.transform(Math.cos(turn), turn * 0.16, 0, 1, 0, 0)
    shade(c, p.accent + "60", 60, 34, () => pill(c, -w / 2 - 11, -h / 2 - 11, w + 22, h + 22, 62, "#1b1a1f"))
    c.strokeStyle = "#5c5963"
    c.lineWidth = 2
    c.beginPath()
    c.roundRect(-w / 2 - 10, -h / 2 - 10, w + 20, h + 20, 61)
    c.stroke()
    clipped(c, -w / 2, -h / 2, w, h, 51, () => {
      c.translate(-w / 2, -h / 2)
      if (image) cover(c, image, 0, 0, w, h)
      else app(c, s, w, h)
    })
    pill(c, -48, -h / 2 + 13, 96, 27, 14, "#000")
    c.beginPath()
    c.arc(32, -h / 2 + 26, 5, 0, TAU)
    c.fillStyle = "#1c2233"
    c.fill()
    c.restore()
    alpha(c, step(s, 1.1, 1.6), () => {
      const align = narrow ? "center" : "left",
        top = narrow ? 82 : 446 - (lines.length - 1) * 23
      for (const [i, line] of lines.entries()) set(c, line, narrow ? 800 : 118, top + i * 46, fitted(c, line, 40, room, caption), p.ink, { ...caption, align })
      for (const [i, note] of notes.entries()) set(c, note, narrow ? 800 : 119, top + lines.length * 46 - 10 + i * 28, 21, p.ink + "c0", { font: "quiet", align })
    })
  },
})
export default motion
