import { mix, type Motion } from "../shared/frame.ts"
import { baked, blend, disc, ground, props, random, set, soft, step } from "../shared/studio.ts"

const length = 7
const cols = 50,
  rows = 20,
  X = 398,
  Y = 292,
  gap = 16.4
const order = baked(() => {
  const r = random(9),
    out = Array.from({ length: cols * rows }, (_, i) => i)
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  const rank: number[] = []
  for (const [k, i] of out.entries()) rank[i] = k / out.length
  return rank
})
const share = (s: number) => 0.01 * step(s, 0.6, 1) + 0.09 * step(s, 1.8, 2.3) + 0.4 * step(s, 3, 3.8) + 0.5 * step(s, 4.4, 5.8)
const motion: Motion = {
  id: "canary-rollout",
  name: "Canary Rollout",
  layer: "Motions",
  description: "A thousand servers as a thousand dots. The new version reaches one in a hundred, then ten, then half, then all of them.",
  tags: ["software", "charts", "deploy", "release", "infrastructure", "dots", "data", "progress", "dense", "small", "status", "devops"],
  duration: length,
  poster: 0.52,
  timing: { fps: 60, marks: { one: 0.6, ten: 1.8, half: 3, all: 4.4 } },
  defaults: props("Version 4.2", "1,000 servers", "#0d1512", "#dfe9e3", "#7ee29a"),
  samples: [
    [0.03, "Start on the old version"],
    [0.16, "Try one percent"],
    [0.36, "Reach ten"],
    [0.55, "Cross the half"],
    [0.76, "Send it to everyone"],
    [0.95, "All on the new version"],
  ],
  cues: [0.6, 1.8, 3, 4.4].map((s, i) => ({ at: s / length, sound: "marimba" as const, note: [62, 65, 69, 74][i], gain: 0.28, room: 0.5 })),
  draw(c, t, p) {
    const s = t * length,
      level = share(s),
      rank = order(),
      off = blend(p.paper, p.ink, 0.24)
    ground(c, p.paper)
    c.fillStyle = off
    for (let i = 0; i < rank.length; i++) {
      const u = soft((level - rank[i]) / 0.03 + (level >= 1 ? 1 : 0)),
        x = X + (i % cols) * gap,
        y = Y + Math.floor(i / cols) * gap
      disc(c, x, y, u ? mix(2.6, 4.6, u) + 3.2 * Math.sin(Math.PI * u) : 2.6, u > 0.4 ? p.accent : off)
    }
    const type = { font: "mono", weight: 400 } as const
    set(c, p.title, X - 4, 236, 21, p.ink, type)
    set(c, Math.round(level * 100) + "%", X + (cols - 1) * gap + 4, 236, 21, p.accent, { ...type, align: "right" })
    set(c, p.subtitle, X - 4, 662, 18, p.ink + "80", type)
    set(c, "0 errors", X + (cols - 1) * gap + 4, 662, 18, p.ink + "80", { ...type, align: "right" })
  },
}
export default motion
