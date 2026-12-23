import { clamp, mix, type Motion } from "../shared/frame.ts"
import { at, baked, ground, hash, path, props, random, type Pen } from "../shared/studio.ts"

const length = 9
const land = baked(() => {
  const r = random(23),
    out: [number, number][] = []
  let y = 700
  for (let x = -40; x <= 1680; x += 34) {
    const pad = x > 930 && x < 1080
    if (!pad) y = Math.max(560, Math.min(850, y + (r() - 0.5) * 128))
    else y = 742
    out.push([x, y])
  }
  return out
})
const strokes: Record<string, string> = {
  A: "0,6 0,2 2,0 4,2 4,6|0,4 4,4", B: "0,0 0,6 3,6 4,5 4,4 3,3 0,3|0,0 3,0 4,1 4,2 3,3", C: "4,0 0,0 0,6 4,6", D: "0,0 0,6 2,6 4,4 4,2 2,0 0,0", E: "4,0 0,0 0,6 4,6|0,3 3,3", F: "4,0 0,0 0,6|0,3 3,3", G: "4,1 4,0 0,0 0,6 4,6 4,3 2,3", H: "0,0 0,6|4,0 4,6|0,3 4,3", I: "0,0 4,0|2,0 2,6|0,6 4,6", J: "4,0 4,6 1,6 0,4", K: "0,0 0,6|4,0 0,3 4,6", L: "0,0 0,6 4,6", M: "0,6 0,0 2,2 4,0 4,6", N: "0,6 0,0 4,6 4,0", O: "0,0 4,0 4,6 0,6 0,0", P: "0,6 0,0 4,0 4,3 0,3", Q: "0,0 4,0 4,4 2,6 0,6 0,0|2,4 4,6", R: "0,6 0,0 4,0 4,3 0,3|1,3 4,6", S: "4,0 0,0 0,3 4,3 4,6 0,6", T: "0,0 4,0|2,0 2,6", U: "0,0 0,6 4,6 4,0", V: "0,0 2,6 4,0", W: "0,0 0,6 2,4 4,6 4,0", X: "0,0 4,6|4,0 0,6", Y: "0,0 2,2 4,0|2,2 2,6", Z: "0,0 4,0 0,6 4,6",
  "0": "0,0 4,0 4,6 0,6 0,0", "1": "2,0 2,6", "2": "0,0 4,0 4,3 0,3 0,6 4,6", "3": "0,0 4,0 4,6 0,6|0,3 4,3", "4": "0,0 0,3 4,3|4,0 4,6", "5": "4,0 0,0 0,3 4,3 4,6 0,6", "6": "0,0 0,6 4,6 4,3 0,3", "7": "0,0 4,0 4,6", "8": "0,0 4,0 4,6 0,6 0,0|0,3 4,3", "9": "4,6 4,0 0,0 0,3 4,3", "-": "0,3 4,3", ".": "2,6 2,5.4",
}
const beam = (c: Pen, points: readonly (readonly [number, number])[], color: string) => {
  c.globalAlpha = 0.16
  path(c, points, color, 9)
  c.globalAlpha = 0.32
  path(c, points, color, 4.4)
  c.globalAlpha = 1
  path(c, points, "#f2fbff", 1.5)
}
function write(c: Pen, text: string, x: number, y: number, k: number, color: string, right = false) {
  const list = [...text.toUpperCase()]
  if (right) x -= list.length * 6 * k - 2 * k
  for (const [i, letter] of list.entries())
    for (const line of (strokes[letter] ?? "").split("|")) {
      if (!line) continue
      beam(c, line.split(" ").map((pair) => { const [a, b] = pair.split(",").map(Number); return [x + (i * 6 + a) * k, y + b * k] as const }), color)
    }
}
const ship = ["-9,-4 -9,-14 -4,-20 4,-20 9,-14 9,-4 -9,-4", "-9,-4 -12,2 12,2 9,-4", "-10,2 -17,14", "10,2 17,14", "-21,14 -13,14", "21,14 13,14", "-4,2 -6,8 6,8 4,2"]
const motion: Motion = {
  id: "vector-lander",
  name: "Vector Lander",
  layer: "Sequences",
  description: "A 1979 arcade screen drawn by an electron beam. Kill the sideways drift, feather the engine and touch down softly.",
  tags: ["old screens", "1979", "arcade", "vector", "crt", "game", "space", "moon", "retro", "lines", "glow", "landing"],
  duration: length,
  poster: 0.74,
  timing: { fps: 60, marks: { burn: 1.6, land: 7 } },
  defaults: props("Soft landing", "Score 2750", "#05070a", "#8fd0ff", "#8fd0ff"),
  samples: [
    [0.03, "Drift in sideways"],
    [0.2, "Turn and burn"],
    [0.42, "Slow the fall"],
    [0.6, "Line up the pad"],
    [0.79, "Touch down"],
    [0.95, "Read the score"],
  ],
  cues: [
    ...[1.6, 3.2, 4.4, 5.4, 6.2].map((s, i) => ({ at: s / length, sound: "static" as const, length: 0.7 - i * 0.08, gain: 0.16, pitch: -14 })),
    { at: 7 / length, sound: "arcade", note: 60, gain: 0.2 },
    { at: 7.4 / length, sound: "arcade", note: 72, gain: 0.2 },
  ],
  draw(c, t, p) {
    const s = t * length,
      u = clamp(s / 7),
      x = mix(190, 1006, 1 - (1 - u) ** 1.9),
      y = mix(130, 726, u ** 0.86 * (0.5 + 0.5 * u)),
      tilt = -0.95 * (1 - clamp(u * 1.35)) ** 0.8,
      flicker = 0.93 + 0.07 * hash(Math.floor(s * 30), 1),
      down = s >= 7
    ground(c, p.paper)
    c.lineCap = c.lineJoin = "round"
    c.globalAlpha = flicker
    beam(c, land(), p.ink)
    for (let i = 0; i < 40; i++) {
      c.fillStyle = p.ink
      c.globalAlpha = 0.25 + 0.5 * hash(i, 4)
      c.fillRect(hash(i, 1) * 1600, hash(i, 2) * 520, 2, 2)
    }
    beam(c, [[956, 742], [1062, 742]], "#fff")
    if (Math.floor(s * 2) % 2 || down) write(c, "5X", 986, 768, 2.8, p.ink)
    at(c, x, y, 1.28, tilt, () => {
      for (const line of ship) beam(c, line.split(" ").map((pair) => pair.split(",").map(Number) as [number, number]), p.ink)
      const burning = [1.6, 3.2, 4.4, 5.4, 6.2].some((from, i) => s > from && s < from + 0.8 - i * 0.08)
      if (burning) beam(c, [[-5, 9], [0, 24 + 22 * hash(Math.floor(s * 40), 7)], [5, 9]], p.ink)
    })
    const pad = (n: number, w: number) => String(Math.max(0, Math.round(n))).padStart(w, "0")
    write(c, "SCORE", 60, 54, 3.4, p.ink)
    write(c, down ? "2750" : "0500", 200, 54, 3.4, p.ink)
    write(c, "FUEL", 60, 92, 3.4, p.ink)
    write(c, pad(820 - s * 62, 4), 200, 92, 3.4, p.ink)
    write(c, "ALTITUDE", 1420, 54, 3.4, p.ink, true)
    write(c, pad((726 - y) * 2.1, 4), 1540, 54, 3.4, p.ink, true)
    write(c, "DRIFT", 1420, 92, 3.4, p.ink, true)
    write(c, pad((1 - u) ** 0.9 * 78, 4), 1540, 92, 3.4, p.ink, true)
    if (s > 7.4) {
      const k = 8
      write(c, p.title, 800 - (p.title.length * 6 - 2) * k * 0.5, 320, k, p.ink)
      if (s > 8) write(c, p.subtitle, 800 - (p.subtitle.length * 6 - 2) * 2, 400, 4, p.ink)
    }
    c.globalAlpha = 1
  },
}
export default motion
