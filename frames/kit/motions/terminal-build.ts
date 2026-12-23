import { type Motion } from "../shared/frame.ts"
import { ground, props, set } from "../shared/studio.ts"

const length = 7
const motion: Motion = {
  id: "terminal-build",
  name: "Terminal Build",
  layer: "Motions",
  description: "Type one command and read what it does. A full-screen terminal in amber, close enough to count the characters.",
  tags: ["old screens", "software", "terminal", "cli", "command line", "code", "developer", "typing", "build", "amber", "mono", "install"],
  duration: length,
  poster: 0.9,
  timing: { fps: 60, marks: { type: 0.4, run: 2.3, done: 5.6 } },
  defaults: props("sodium frames add split-flap swiss-numeral", "Ready in 1.9 s", "#17110a", "#d9a441", "#ffe2a0"),
  samples: [
    [0.03, "Wait at the prompt"],
    [0.2, "Type the command"],
    [0.38, "Resolve the packages"],
    [0.55, "Copy the files"],
    [0.75, "Fill the bar"],
    [0.95, "Report the time"],
  ],
  cues: [
    ...Array.from({ length: 26 }, (_, i) => ({ at: (0.4 + i * 0.066) / length, sound: "keys" as const, gain: 0.2, length: 0.05, pitch: (i % 5) - 2 })),
    { at: 2.3 / length, sound: "press", gain: 0.4 },
    { at: 5.6 / length, sound: "bell", note: 81, gain: 0.16 },
  ],
  draw(c, t, p) {
    const s = t * length,
      size = 34,
      lead = 54,
      x = 96,
      type = { font: "mono", weight: 400 } as const,
      typed = p.title.slice(0, Math.max(0, Math.floor((s - 0.4) / (1.72 / p.title.length))))
    ground(c, p.paper)
    let y = 150
    const line = (text: string, color = p.ink) => {
      set(c, text, x, y, size, color, type)
      y += lead
    }
    set(c, "~/studio", x, y, size, p.ink + "90", type)
    y += lead
    set(c, "$", x, y, size, p.ink + "90", type)
    const wide = set(c, typed, x + 41, y, size, p.accent, type)
    if (s < 2.3 && (s < 0.4 || s > 2.15 ? Math.floor(s * 2.4) % 2 === 0 : true)) {
      c.fillStyle = p.accent
      c.fillRect(x + 45 + wide, y - 29, 19, 38)
    }
    y += lead * 1.5
    if (s < 2.3) return
    const work = [["Resolved", "3 packages"], ["Copied", "kit/shared/studio.ts"], ["Copied", "kit/motions/split-flap.ts"], ["Copied", "kit/motions/swiss-numeral.ts"], ["Linked", "16 typefaces"]]
    for (const [i, [verb, thing]] of work.entries()) {
      if (s < 2.5 + i * 0.36) break
      set(c, thing, x + 220, y, size, p.ink, type)
      line(verb, p.ink + "90")
    }
    if (s > 4.4) {
      const n = Math.min(40, Math.floor((s - 4.4) * 36))
      y += lead * 0.5
      set(c, "·".repeat(40 - n), x + n * 20.4, y, size, p.ink + "60", type)
      line("#".repeat(n), p.ink)
    }
    if (s > 5.6) {
      y += lead * 0.5
      line(p.subtitle, p.accent)
    }
  },
}
export default motion
