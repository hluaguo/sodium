import { rand, TAU, exp, sin, max } from "./draw.ts"
import type { Cue } from "./motion.ts"
const hz = 48000
export function sounds(ctx: BaseAudioContext) {
  const main = ctx.createGain()
  main.connect(ctx.destination)
  function tone(t: number, f: number, end: number, d: number, level: number, tau: number, pan = 0) {
    const wave = ctx.createOscillator(),
      amp = ctx.createGain(),
      p = ctx.createStereoPanner()
    p.pan.value = pan
    wave.type = "sine"
    wave.frequency.setValueAtTime(f, t)
    wave.frequency.exponentialRampToValueAtTime(end, t + d)
    amp.gain.setValueAtTime(0, t)
    amp.gain.linearRampToValueAtTime(level, t + 0.003)
    amp.gain.setTargetAtTime(0, t + 0.004, tau)
    wave.connect(amp).connect(p).connect(main)
    wave.start(t)
    wave.stop(t + tau * 9 + d)
  }
  function bell(t: number, f: number, v: number, pan: number) {
    for (const [n, h, tail] of [
      [1, 1, 0.142],
      [2.003, 0.31, 0.09],
      [3.73, 0.105, 0.042],
      [5.18, 0.055, 0.038],
    ])
      tone(t, f * n, f * n * 0.9995, 0.112, v * h, tail, pan)
  }
  function crumble(t: number, seed: number, power: number, dur: number) {
    const r = rand(seed)
    const b = ctx.createBuffer(1, Math.ceil(hz * (dur + 0.1)), hz)
    const a = b.getChannelData(0)
    for (let i = 0; i < 102; i++) {
      const start = Math.floor(hz * dur * (0.01 + r() ** 2)),
        pitch = 300 + r() ** 2 * 4750
      const tau = 0.001 + r() ** 2 * 0.012,
        gain = (0.035 + r() ** 4 * 0.22) * (1 - (0.58 * start) / hz / dur)
      let low = 0
      for (let j = 0; j < hz * tau * 6; j++) {
        const age = j / hz,
          z = r() - 0.5
        low += 0.45 * (z - low)
        a[start + j] += gain * exp(-age / tau) * (0.53 * sin(TAU * pitch * age) + low + 0.75 * (z - low))
      }
    }
    let peak = 0.001
    for (const x of a) peak = max(peak, Math.abs(x))
    const src = ctx.createBufferSource(),
      amp = ctx.createGain()
    src.buffer = b
    amp.gain.value = power / peak
    src.connect(amp).connect(main)
    src.start(t)
  }
  function play(cue: Cue, t = ctx.currentTime) {
    if (cue === "jump1" || cue === "jump2") {
      const k = cue === "jump1" ? 1 : 1.25,
        p = cue === "jump1" ? -0.38 : 0.38
      tone(t, 310 * k, 1140 * k, 0.113, 0.175, 0.048, p)
      tone(t, 156 * k, 570 * k, 0.113, 0.18, 0.052, p)
      bell(t + 0.108, 783.99 * k, 0.061, p)
      crumble(t + 0.285, 17, 0.25, 0.092)
      tone(t + 0.343, 210, 86, 0.06, 0.24, 0.025, p)
    } else if (cue === "stamp") {
      tone(t, 338, 65, 0.067, 0.29, 0.033)
      tone(t + 0.041, 557, 111, 0.045, 0.17, 0.016)
      crumble(t, 83, 0.32, 0.043)
      bell(t + 0.058, 1174.66, 0.065, 0.05)
    } else if (cue === "ping") {
      bell(t, 987.77, 0.119, -0.13)
      bell(t + 0.115, 1318.51, 0.112, 0.14)
    } else if (cue === "merry") {
      for (const [i, h] of [783.99, 987.77, 1174.66, 1567.98].entries()) {
        const s = t + [0, 0.091, 0.19, 0.32][i]
        bell(s, h, 0.105, (i - 1.5) * 0.22)
        tone(s, h / 4, h / 4, 0.12, 0.05, 0.11)
        crumble(s + 0.05, 550 + i, 0.037, 0.044)
      }
    } else {
      const i = Number(cue.slice(-1))
      crumble(t, 143 * i, 0.45, 0.142)
      crumble(t + 0.071, 187 * i, 0.25, 0.094)
      tone(t, 340 + i * 64, 80 + i * 25, 0.039, 0.23, 0.024)
      tone(t + 0.061, 229 + i * 48, 69, 0.065, 0.135, 0.018)
    }
  }
  return { play, mute: (off: boolean) => main.gain.setTargetAtTime(off ? 0 : 1, ctx.currentTime, 0.012) }
}
