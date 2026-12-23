import { type Cue, mix } from "../shared/frame.ts"
import { noise, path, rule, set, stock } from "../shared/studio.ts"
import { degrees, framework } from "../shared/music.ts"

/** A dry tail with a protected interval immediately BEFORE the next cut.
 * An empty interval stays silent, including the decay of the previous note. */
export function breathingRoom(bpm: number) {
  return (0.703 * 120) / bpm
}
export default framework({
  id: "breath-gap",
  name: "Breath Gap",
  role: "texture",
  description:
    "Withdraw a single pitched texture before each reveal and let it return on the cut. At 120 BPM this part leaves 703 ms clear for the picture.",
  tags: ["pre-roll", "rest", "anticipation", "negative space", "pause", "reveal", "silence", "tail"],
  inputs: ["Reveal times in seconds", "Tempo for the silence length", "Scale degrees and texture voice"],
  voices: ["pad", "reed", "strings", "organ", "flute", "motor"],
  prompt:
    "Send just the reveals as cuts. Give Breath Gap my own motif. Keep other parts out of the gap when I need a complete drop to silence. Slow the tempo to widen the space.",
  defaults: { title: "Breathe", subtitle: "before / the cut", paper: "#e9dcc0", ink: "#2a1d12", accent: "#a5281c" },
  poster: 0.314,
  samples: [
    [0.029, "Start the tone"],
    [0.16, "Withdraw"],
    [0.256, "Hold air"],
    [0.375, "Return on cue"],
    [0.614, "Leave room"],
    [0.755, "Land again"],
  ],
  write(plan) {
    if (!plan.motif.length) return []
    const gap = breathingRoom(plan.bpm)
    const notes: Cue[] = []
    for (const [i, at] of plan.cuts.entries()) {
      const next = plan.cuts[i + 1]
      const free = (next === undefined ? plan.duration : next - gap) - at
      if (free < 0.045) continue
      notes.push({
        at,
        length: Math.min(free, ((0.5 + plan.density) * 240) / plan.bpm),
        gain: 0.23 + 0.3 * plan.density,
        room: 0,
        note: degrees(plan, plan.motif[i % plan.motif.length]),
        sound: "pad",
        pan: i % 2 ? 0.17 : -0.17,
      })
    }
    return notes
  },
  diagram(c, t, p, cues) {
    c.drawImage(stock(p.paper, 26, 9), 0, 0, 1600, 900)
    const X = (u: number) => 440 + 940 * u,
      line = (i: number) => 372 + i * 40
    for (let i = 0; i < 4; i++) path(c, Array.from({ length: 64 }, (_, k) => [300 + k * 17.2, line(i) + 3 * (noise(k / 9, i * 5) - 0.5)] as const), p.accent, 2.6)
    set(c, p.title.slice(0, 1), 178, 512, 214, p.accent, { font: "fell", align: "center" })
    const words = [p.title.slice(1), ...p.subtitle.split(" / ")]
    const square = (x: number, y: number, color: string) => {
      c.fillStyle = color
      c.beginPath()
      c.moveTo(x - 15, y - 13)
      c.quadraticCurveTo(x, y - 7, x + 15, y - 14)
      c.lineTo(x + 14, y + 13)
      c.quadraticCurveTo(x, y + 8, x - 14, y + 14)
      c.fill()
    }
    for (const [i, q] of cues.entries()) {
      const sung = t >= q.at,
        live = sung && t < q.at + q.length! / 4,
        y = line(2) - (q.note! - 60) * 20,
        x = X(q.at),
        end = X(q.at + q.length! / 4),
        color = live ? p.accent : p.ink
      square(x, y, color)
      square(x + 33, y + 20, color)
      square(x + 66, y, color)
      rule(c, x + 80, y - 10, x + 80, y + 46, color, 3)
      if (live) rule(c, x + 98, y, mix(x + 98, end, (t - q.at) / (q.length! / 4)), y, p.accent + "70", 6)
      set(c, words[i] ?? "", i ? x - 14 : x - 112, 610, 52, p.ink, { font: "fell" })
      if (i < cues.length - 1) {
        const gap = mix(end, X(cues[i + 1].at), 0.5)
        rule(c, gap, line(0) - 22, gap, line(0) + 18, p.ink, 3.4)
      }
    }
    rule(c, 1392, line(0), 1392, line(3), p.ink, 3)
    rule(c, 1402, line(0), 1402, line(3), p.ink, 3)
  },
})
