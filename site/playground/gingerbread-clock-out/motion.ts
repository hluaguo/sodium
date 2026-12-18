import { type Pose } from "./actor.ts"
import { sin, cos, abs, PI, TAU, exp, max, sat, mix, step, smooth } from "./draw.ts"

type Phase = "ready" | "running" | "cornered" | "caught" | "message" | "snack" | "done"
export type Cue = "jump1" | "jump2" | "stamp" | "ping" | "crunch1" | "crunch2" | "crunch3" | "merry"
export const bites = [2.03, 2.38, 2.73]
const score: [number, Cue][] = [
  [0, "stamp"],
  [0.46, "ping"],
  [bites[0], "crunch1"],
  [bites[1], "crunch2"],
  [bites[2], "crunch3"],
  [2.94, "merry"],
]
const home = { x: 216, y: 264, s: 1.095, angle: -0.03 }
const left = { x: 133, y: 235, s: 0.844, angle: -0.16 }
const right = { x: 296, y: 314, s: 0.841, angle: 0.14 }
const spot = (n: number) => (n <= 0 ? home : n % 2 === 1 ? left : right)
export const mouth = (p: Pose) => ({ x: p.x - 25 * p.s * sin(p.angle), y: p.y + 25 * p.s * cos(p.angle) })
export const center = (p: Pose) => ({ x: p.x - 101 * p.s * sin(p.angle), y: p.y + 101 * p.s * cos(p.angle) })
export const closeTo = (p: Pose, x: number, y: number, pad: number) => {
  const a = center(p),
    u = x - a.x,
    v = y - a.y,
    k = cos(p.angle),
    l = sin(p.angle)
  const dx = abs(u * k + v * l),
    dy = abs(v * k - u * l)
  return dx < (109 + pad) * p.s && dy < (39 + pad) * p.s
}
const ring = (t: number) => (t < 0 ? 0 : sin(t * 26) * Math.exp(-t * 9))
const pulse = (x: number, mid: number, r: number) => smooth(1 - abs(mid - x) / r)
export class Chase {
  slips = 0
  launch = -99
  caught = Infinity
  quiet: boolean
  limit: number
  cursor = { x: 216, y: 428 }
  lastCue = -1
  cue: (s: Cue) => void = () => {}

  constructor(quiet: boolean, limit = 2) {
    this.quiet = quiet
    this.limit = limit
  }

  reset(limit = this.limit) {
    this.limit = limit
    this.caught = Infinity
    this.slips = 0
    this.launch = -99
    this.lastCue = -1
  }

  step(t: number) {
    if (t < this.caught) return
    const now = t - this.caught
    while (this.lastCue + 1 < score.length && score[this.lastCue + 1][0] <= now + 0.00001) {
      const [at, cue] = score[++this.lastCue]
      if (now - at < 0.35) this.cue(cue)
    }
  }
  phase(t: number): Phase {
    const r = t - this.caught
    if (r >= 2.89 || (this.quiet && r >= 1.65)) return "done"
    if (r >= 0) return r < 0.45 ? "caught" : r < 1.66 ? "message" : "snack"
    if (this.quiet || this.slips >= this.limit) return "cornered"
    return this.slips ? "running" : "ready"
  }
  dodge(t: number) {
    if (this.caught !== Infinity || this.quiet || this.slips >= this.limit || t - this.launch < 0.45) return false
    this.launch = t
    this.slips++
    this.cue(this.slips % 2 === 1 ? "jump1" : "jump2")
    return true
  }
  track(t: number, x: number, y: number) {
    this.cursor = { x, y }
    return closeTo(this.pose(t), x, y, 6) && this.dodge(t)
  }
  click(t: number, x: number, y: number, direct: boolean) {
    if (this.phase(t) === "done") {
      this.reset()
      return true
    }
    if (t >= this.caught) return false
    if (!direct && !this.quiet) {
      const p = this.pose(t)
      const onBody = Math.hypot(x - p.x, y - p.y) < 86 * p.s
      if (!closeTo(p, x, y, 24) && !onBody) return false
      if (this.slips < this.limit) return this.dodge(t)
      if (t - this.launch < 0.3) return false
    }
    this.caught = t
    return true
  }
  pose(t: number): Pose {
    const n = this.slips,
      a = spot(n - 1),
      b = spot(n)
    const u = t - this.launch,
      travel = sat(u / 0.426),
      f = smooth(travel),
      stretch = sin(PI * travel),
      land = ring(u - 0.36)
    const go = n % 2 === 1 ? -1 : 1
    const r = t - this.caught,
      reduced = this.quiet
    const chase = n ? max(stretch, 0) : 0,
      hop = step(r, 0, 0.47)
    let x = mix(a.x, b.x, f) + go * land * 8,
      y = mix(a.y, b.y, f) - (n === 1 ? 25 : 53) * chase + land * 13
    let s = mix(a.s, b.s, f) - 0.055 * chase - 0.043 * land,
      angle = mix(a.angle, b.angle, f) + go * 0.205 * chase
    let stride = sin(TAU * travel * 1.84) * chase,
      run = chase,
      tilt = 0.038 * sin(3 * t) + chase * 0.086 * go
    let open = 0,
      done = false,
      press = 0
    let mode: Pose["mode"] = n ? "run" : "smile"
    const eyes = this.cursor
    let dx = 2.2 * Math.tanh((eyes.x - x) / 64),
      dy = 2 * Math.tanh((eyes.y - y) / 110)
    let ears = chase * 0.5 * sin(travel * TAU * 1.44) + land * 0.57 + 0.17 * sin(t * 3.9)
    const blink = max(pulse((t + 0.9) % 3.3, 0.38, 0.076), pulse(u, 0.2, 0.055))
    if (r >= 0) {
      const spring = ring(r - 0.38)
      x = mix(x, 216, hop)
      y = mix(y, 241, hop) - sin(hop * PI) * 22 + spring * 12
      s = mix(s, 0.93, hop) + spring * 0.046
      angle = mix(angle, 0, hop)
      press = pulse(r, 0.072, 0.117)
      run = 0
      stride = 0
      mode = "happy"
      tilt = 0.032 * sin(4 * t)
      dx = 0
      dy = 0
      if (r >= 0.455 && r < 1.75) {
        mode = "gasp"
        dy = 4.1
        const j = pulse(r, 0.61, 0.23)
        y -= 13 * j
        angle = 0.046 * step(r, 0.6, 0.93)
        tilt = 0.08 * j
      }
      if (r >= 1.56 && r < 2.88) {
        const lean = step(r, 1.55, 1.94) - step(r, 2.68, 2.97)
        if (r >= 1.75) mode = "bite"
        x += 40 * lean
        y += 17 * lean
        angle = -0.085 * lean
        for (const v of bites) {
          open += pulse(r, v - 0.094, 0.153)
          const snap = pulse(r, v + 0.02, 0.096)
          tilt -= 0.14 * snap
          y += 12 * snap
          ears += snap * 0.5
        }
        dy = 3
      }
      if (r >= 2.77) {
        done = true
        mode = "happy"
        const wave = step(r, 2.8, 3.22)
        x = 216 + 40 * (1 - step(r, 2.68, 2.97))
        angle = -0.1 * (1 - wave)
        y = mix(y, 264, wave) - sin(wave * PI) * 24
        s = mix(s, 1.08, wave)
        tilt = -0.07 + 0.055 * sin((r - 3) * 4)
        stride = -0.74 * sin(PI * wave)
        run = sin(PI * wave)
        ears = sin((r - 2.9) * 16) * exp(-max(0, r - 3) * 4)
      }
    }
    if (reduced) {
      done = r >= 1.65
      return {
        x: 216,
        y: 240,
        s: 0.948,
        angle: 0,
        run: 0,
        stride: 0,
        done,
        mode: done ? "happy" : r > 0.45 ? "gasp" : "smile",
        press: 0,
        open: 0,
        dx: 0,
        dy: 0,
        blink: 0,
        tilt: 0,
        ears: 0,
      }
    }
    return { x, y: y + sin(t * 3.7) * 1.9, s, angle, run, stride, tilt, ears, dx, dy, blink, open, press, done, mode }
  }
}
