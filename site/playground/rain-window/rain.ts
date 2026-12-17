import rain from "./rain.mp3"
import { createSignal, onSettled } from "solid-js"

export function useRain(position: () => number) {
  const [sound, setSound] = createSignal(false)
  const [failed, setFailed] = createSignal(false)
  let context: AudioContext | undefined
  let slide: ReturnType<typeof weather> | undefined
  let muted = false
  let starting = false

  function mute() {
    muted = true
    setSound(false)
    void context?.suspend()
  }
  async function listen(force = false) {
    if (force) muted = false
    if (starting || sound() || muted) return
    starting = true
    setFailed(false)
    try {
      const ctx = (context ??= new AudioContext())
      await ctx.resume()
      if (!slide) {
        const response = await fetch(rain)
        const buffer = await ctx.decodeAudioData(await response.arrayBuffer())
        if (ctx.state === "closed") return
        slide = weather(ctx, buffer)
      }
      slide(position())
      setSound(!muted && ctx.state === "running")
    } catch {
      setFailed(true)
    } finally {
      starting = false
    }
  }
  function reset() {
    mute()
    muted = false
    setFailed(false)
  }
  onSettled(() => () => {
    void context?.close()
  })
  return {
    sound,
    failed,
    listen,
    reset,
    toggle: () => (sound() ? mute() : void listen(true)),
    update: (p: number) => slide?.(p),
  }
}

const hz = 44100
const tau = 2 * Math.PI
function noise(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
function transmit(f: number) {
  return { gain: 0.105 + 0.895 * f ** 0.94, hz: 520 + 14500 * f ** 1.6 }
}
function weather(ctx: BaseAudioContext, sound: AudioBuffer) {
  const r = noise(633051)
  const source = ctx.createBufferSource()
  source.buffer = sound
  source.loop = true
  const pane = ctx.createBiquadFilter()
  pane.type = "lowpass"
  pane.Q.value = -4
  const level = ctx.createGain()
  const dc = ctx.createBiquadFilter()
  dc.type = "highpass"
  dc.frequency.value = 85
  const master = ctx.createGain()
  master.gain.value = 1.65
  source.connect(dc).connect(pane).connect(level).connect(master).connect(ctx.destination)
  const clack = ctx.createBuffer(1, Math.floor(hz * 0.15), hz)
  const data = clack.getChannelData(0)
  for (let i = 0; i < data.length; i++) {
    const tt = i / hz
    let v = 0
    for (const [delay, scale] of [
      [0, 0.155],
      [0.034, 0.069],
    ]) {
      const u = tt - delay
      if (u < 0) continue
      v +=
        scale *
        Math.exp(-u * 43) *
        (1 - Math.exp(-u * 1700)) *
        (0.51 * Math.sin(tau * 233 * u) +
          0.31 * Math.sin(tau * 462 * u) +
          0.21 * Math.sin(tau * 1049 * u) +
          (r() - 0.5) * 1.7 * Math.exp(-u * 240))
    }
    data[i] = v
  }
  let prev = -1
  function slide(open: number, when = ctx.currentTime) {
    const settings = transmit(open)
    if (prev === open) return
    for (const [param, value] of [
      [level.gain, settings.gain],
      [pane.frequency, settings.hz],
    ] as const) {
      if (prev === -1) param.setValueAtTime(value, when)
      else param.setTargetAtTime(value, when, 0.021)
    }
    if ((open === 0 || open === 1) && prev !== -1) {
      const stop = ctx.createBufferSource()
      stop.buffer = clack
      const g = ctx.createGain()
      g.gain.value = open === 1 ? 0.47 : 0.67
      stop.connect(g).connect(master)
      stop.start(when)
    }
    prev = open
  }
  source.start()
  return slide
}
