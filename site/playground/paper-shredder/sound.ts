import { TAU, min, clamp, rng, exp, sin, cos } from "./paint.ts"
const rate = 48000
export type Cue = "grip" | "release" | "stop" | "click" | "bell" | "reverse"
function bank() {
  const r = rng(97341)
  const roll = (rev: boolean) => {
    const s = new Float32Array(rate * 2)
    let low = 0,
      m = 0,
      hi = 0,
      phase = 0
    for (let i = 0; i < s.length; i++) {
      const t = i / rate,
        w = t * TAU,
        n = r() * 2 - 1
      low += 0.042 * (n - low)
      m += 0.31 * (n - m)
      hi += 0.81 * (n - hi)
      const wobble = 0.22 * sin(w * 3) + 0.033 * cos(w * 17) + 0.024 * sin(w * 11)
      phase = w * (rev ? 60 : 46) + wobble
      const teeth = 0.56 + 0.44 * sin(w * (rev ? 23 : 19) + 0.12 * sin(0.5 * w)) ** 3
      const chassis =
        sin(phase * 2) * 0.046 + sin(phase * 3 + 0.34) * 0.048 + sin(phase * 6 + 0.24) * 0.024 + sin(phase * 13) * 0.006
      const whirr = 0.018 * sin(phase * 10 + 0.7 * sin(phase * 2)) + 0.014 * sin(phase * 17 + 0.38 * cos(phase * 2))
      const pulp = (low * 0.33 + (m - low) * 0.105 + (hi - m) * 0.036) * teeth
      s[i] = (rev ? 0.87 : 1) * chassis + whirr + pulp
    }
    for (let i = 0; i < 2840; i++) {
      const start = Math.floor(r() * s.length),
        freq = 1000 + r() * 4200
      const a = (0.015 + r() ** 4 * 0.07) * (rev ? 0.52 : 1)
      const d = 12 + r() ** 2 * 89
      for (let k = 0; k < d * 4; k++) {
        s[(start + k) % s.length] += a * exp(-k / d) * (0.6 * (r() - 0.5) + 0.67 * sin((TAU * freq * k) / rate))
      }
    }
    for (let i = 0; i < 38; i++) {
      const start = Math.floor((rate * 2 * (i + r() * 0.12)) / 38)
      for (let j = 0; j < 1700; j++) {
        const t = j / rate
        s[(start + j) % s.length] +=
          (rev ? 0.051 : 0.108) * exp(-t * 147) * (sin(350 * t * TAU) + sin(799 * t * TAU) * 0.3 + (r() - 0.5) * 0.92)
      }
    }
    return s
  }
  const effect = (name: Cue) => {
    const s = new Float32Array(Math.floor(rate * (name === "bell" ? 0.76 : 0.32)))
    let l = 0
    for (let i = 0; i < s.length; i++) {
      const t = i / rate,
        pi = TAU * t,
        n = r() * 2 - 1
      l += 0.34 * (n - l)
      let v = 0
      if (name === "bell") {
        for (const [k, f] of [1318.51, 1760].entries()) {
          const u = t - k * 0.087
          if (u > 0)
            v += (sin(TAU * f * u) + 0.25 * sin(2.002 * TAU * f * u)) * 0.066 * exp(-u * 8.75) * min(1, u * 440)
        }
      } else if (name === "grip" || name === "release") {
        v = (n * 0.038 + l * 0.16) * (0.56 + 0.44 * sin(pi * 32)) * exp(-23 * t)
      } else {
        for (const [delay, g] of [
          [0, 1],
          [name === "stop" ? 0.05 : 0.031, 0.48],
        ]) {
          const u = t - delay
          if (u < 0) continue
          const f = name === "reverse" ? 535 : name === "click" ? 760 : 323
          const q = u * TAU
          v +=
            g *
            (exp(-u * 63) * (0.12 * sin(q * (f * 0.25)) + 0.128 * sin(q * f) + 0.072 * sin(q * f * 1.58)) +
              (l * 0.55 + n * 0.08) * exp(-u * 219))
        }
        if (name === "reverse" || name === "stop") {
          v += sin(pi * (name === "reverse" ? 316 + 938 * t : 452 - 620 * t)) * 0.049 * exp(-13 * t)
        }
      }
      s[i] = v * min(1, i / 6)
    }
    return s
  }
  return {
    forward: roll(false),
    reverseDrive: roll(true),
    click: effect("click"),
    stop: effect("stop"),
    reverse: effect("reverse"),
    grip: effect("grip"),
    release: effect("release"),
    bell: effect("bell"),
  }
}
let stock: ReturnType<typeof bank> | undefined
export function preload() {
  stock ??= bank()
  return stock
}
export function motor(ctx: BaseAudioContext) {
  const stock = preload()
  const output = ctx.createGain()
  output.connect(ctx.destination)
  const buffer = (samples: Float32Array) => {
    const b = ctx.createBuffer(1, samples.length, rate)
    b.getChannelData(0).set(samples)
    return b
  }
  const voices = [stock.forward, stock.reverseDrive].map((src) => {
    const s = ctx.createBufferSource(),
      level = ctx.createGain()
    level.gain.value = 0
    s.buffer = buffer(src)
    s.loop = true
    s.connect(level)
    level.connect(output)
    s.start()
    return level.gain
  })
  return {
    mute(quiet: boolean) {
      output.gain.setTargetAtTime(quiet ? 0 : 1, ctx.currentTime, 0.009)
    },
    power(v: number, back: boolean) {
      for (let i = 0; i < 2; i++) {
        const vol = i === Number(back) ? clamp(v) : 0
        voices[i].setTargetAtTime(vol, ctx.currentTime, vol === 0 ? 0.033 : 0.018)
      }
    },
    hit(name: Cue) {
      const voice = ctx.createBufferSource()
      voice.buffer = buffer(stock[name])
      voice.connect(output)
      voice.start()
    },
  }
}
