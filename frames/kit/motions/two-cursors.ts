import { clamp, mix, type Motion } from "../shared/frame.ts"
import { at, disc, ground, measure, pill, props, set, soft, type Pen } from "../shared/studio.ts"

const length = 8
const type = { font: "serif", weight: 400 } as const
const body = 31
function flag(c: Pen, x: number, y: number, name: string, color: string) {
  c.fillStyle = color
  c.fillRect(x, y - 32, 2.4, 41)
  const w = measure(c, name, 15, { font: "quiet", weight: 600 }) + 16
  pill(c, x, y - 51, w, 21, 3, color)
  set(c, name, x + 8, y - 36, 14, "#fff", { font: "quiet", weight: 600 })
}
const motion: Motion = {
  id: "two-cursors",
  name: "Two Cursors",
  layer: "Motions",
  description: "Two people edit one paragraph at the same time. One finishes a sentence while the other changes a word above it.",
  tags: ["software", "ui", "document", "collaboration", "multiplayer", "writing", "editor", "typing", "app", "small", "quiet", "text"],
  duration: length,
  poster: 0.8,
  timing: { fps: 60, marks: { type: 0.6, select: 2.6, replace: 3.8 } },
  fields: ["title", "subtitle", "paper", "ink", "accent"],
  defaults: props("We will open the garden in April, once the pear trees have", "stopped sulking.", "#fdfbf6", "#2c2a27", "#c0467a"),
  samples: [
    [0.04, "Open the page"],
    [0.2, "Finish the sentence"],
    [0.38, "Select a word"],
    [0.5, "Type over it"],
    [0.8, "Leave both changes"],
    [0.97, "Hold the page"],
  ],
  cues: Array.from({ length: 24 }, (_, i) => ({ at: 0.08 + i * 0.022, sound: "keys" as const, gain: 0.14, length: 0.05, pan: i % 2 ? 0.4 : -0.4 })),
  draw(c, t, p) {
    const s = t * length,
      x = 500,
      lead = 62,
      blue = "#3563c9"
    ground(c, p.paper)
    const swap = Math.max(0, Math.floor((s - 3.8) / 0.12)),
      old = "small",
      fresh = "secret".slice(0, swap),
      chosen = s > 2.6 && s < 3.8
    set(c, "Notes for spring", x, 268, 46, p.ink, { ...type, weight: 500, track: -0.8 })
    let y = 338
    const head = "The orchard was always meant to be a ",
      a = set(c, head, x, y, body, p.ink, type),
      word = s > 3.8 ? fresh : old,
      wide = measure(c, word, body, type)
    if (chosen) pill(c, x + a, y - 28, measure(c, old, body, type) * soft((s - 2.6) / 0.5), 37, 2, p.accent + "38")
    set(c, word, x + a, y, body, p.ink, type)
    y += lead
    set(c, "one. People found it anyway.", x, y, body, p.ink, type)
    y += lead * 1.5
    const words = p.title.split(" ")
    let line = "",
      last = 0
    for (const next of words) {
      if (measure(c, line + next, body, type) > 610) {
        set(c, line, x, y, body, p.ink, type)
        line = ""
        y += lead
      }
      line += next + " "
    }
    last = set(c, line, x, y, body, p.ink, type)
    const n = clamp(Math.floor((s - 0.6) / 0.13), 0, p.subtitle.length),
      tail = set(c, p.subtitle.slice(0, n), x + last, y, body, p.ink, type)
    flag(c, x + last + tail + 1, y, "Omar", blue)
    const go = soft((s - 1.6) / 0.9),
      drag = soft((s - 2.6) / 0.5)
    if (s < 3.2)
      at(c, mix(1180, x + a, go) + drag * measure(c, old, body, type), mix(560, 330, go), 1.25, 0, () => {
        c.fillStyle = p.accent
        c.strokeStyle = "#fff"
        c.lineWidth = 1.6
        const arrow = new Path2D("M0 0V19L5 14.6H12Z")
        c.fill(arrow)
        c.stroke(arrow)
      })
    else flag(c, x + a + wide + 1, 338, "Lena", p.accent)
    for (const [i, color] of [blue, p.accent].entries()) disc(c, 1078 + i * 24, 252, 14, color)
  },
}
export default motion
