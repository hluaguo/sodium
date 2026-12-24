type Curve = (progress: number) => number

export type Layer = {
  hz?: number | Curve
  noise?: [low: number, high: number]
  level: number | Curve
  at?: number
  span?: number
  decay?: number
  attack?: number
}
export type Hit = { layers: Layer[]; ms: number; at?: number; gain?: number }
export type SoundRecipe = { hits: Hit[]; loudness: number; room?: number; reverse?: boolean }
export type Samples = { rate: number; left: Float32Array<ArrayBuffer>; right: Float32Array<ArrayBuffer> }
export type PlayOptions = { gain?: number; pan?: number; semitones?: number; speed?: number; delay?: number }
export type Sound = ((options?: PlayOptions) => () => void) & { samples: () => Samples }

const RATE = 48000
const TAU = Math.PI * 2
const ROOM_MS = 85
const silent = () => {}

let enabled = false
let volume = 1
let context: AudioContext | undefined

export const soundEnabled = () => enabled
export const setSoundEnabled = (on: boolean) => {
  enabled = on
}
export const setSoundVolume = (level: number) => {
  volume = Math.max(0, Math.min(1, level))
}

export const noteHz = (note: number) => 440 * 2 ** ((note - 69) / 12)

export function shift(layers: Layer[], semitones: number): Layer[] {
  const ratio = 2 ** (semitones / 12)
  return layers.map(({ hz, noise, ...layer }) => ({
    ...layer,
    hz: typeof hz === "function" ? (u: number) => hz(u) * ratio : hz && hz * ratio,
    noise: noise && [noise[0] * ratio, noise[1] * ratio],
  }))
}

export const click = (hz: number, level: number, at = 0): Layer[] => [
  { hz, level: 0.53 * level, span: 0.38, at },
  { hz: hz * 1.94, level: 0.28 * level, span: 0.148, at },
  { hz: hz * 4.22, level: 0.19 * level, span: 0.068, at, decay: 6, attack: 0.21 },
  { noise: [730, 8170], level: 0.74 * level, span: 0.067, at },
  { noise: [116, 1720], level: 0.51 * level, span: 0.24, at },
]

export const tick: Layer[] = [
  { hz: 2330, level: 0.41, span: 0.51, decay: 6, attack: 0.18 },
  { hz: 1127, level: 0.46 },
  { noise: [848, 8280], level: 0.42, span: 0.17 },
]

export const bar = (note: number): Layer[] => {
  const hz = noteHz(note)
  return [
    { hz, level: 0.86, decay: 4.3, attack: 2.9 },
    { hz: hz * 4.007, level: 0.22, span: 0.39, decay: 5.6 },
    { hz: hz * 10.066, level: 0.115, span: 0.19 },
    { hz: hz * 2.004, level: 0.12, span: 0.48 },
    { noise: [747 * 2 ** ((note - 65) / 12), 3348 * 2 ** ((note - 65) / 12)], level: 0.24, span: 0.055 },
  ]
}

function drawTone(wave: Float32Array, start: number, length: number, layer: Layer) {
  const { hz, level, decay = 5.8, attack = 1.5 } = layer
  const ramp = 1 / Math.max(1, (attack / 1000) * RATE)
  const tail = 1 / Math.max(1, Math.min(RATE * 0.023, length * 0.22))
  let phase = 0
  for (let i = 0; i < length && start + i < wave.length; i++) {
    const u = i / length
    const pitch = typeof hz === "function" ? hz(u) : hz!
    const amp = typeof level === "function" ? level(u) : level * Math.exp(-decay * u)
    if (pitch < RATE * 0.47)
      wave[start + i]! += amp * Math.sin(TAU * phase) * Math.min(1, i * ramp, (length - i) * tail)
    phase += pitch / RATE
  }
}

function drawNoise(wave: Float32Array, start: number, length: number, layer: Layer, random: () => number) {
  const [low, high] = layer.noise!
  const { level, decay = 6.4 } = layer
  const lowMix = 1 - Math.exp((-TAU * low) / RATE)
  const highMix = 1 - Math.exp((-TAU * high) / RATE)
  const gain = Math.min(3.1, Math.sqrt((0.106 * RATE) / Math.max(80, high - low)))
  let bass = 0
  let treble = 0
  for (let i = 0; i < length && start + i < wave.length; i++) {
    const white = random() * 2 - 1
    bass += (white - bass) * lowMix
    treble += (white - treble) * highMix
    const u = i / length
    wave[start + i]! += (treble - bass) * gain * (typeof level === "function" ? level(u) : level * Math.exp(-decay * u))
  }
}

function drawHit(hit: Hit, seed: number, reverse = false) {
  const length = Math.round((hit.ms / 1000) * RATE)
  const wave = new Float32Array(length)
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (const layer of hit.layers) {
    const start = Math.round((layer.at ?? 0) * length)
    const span = Math.max(1, Math.round((layer.span ?? 1) * length))
    if (layer.noise) drawNoise(wave, start, span, layer, random)
    if (layer.hz) drawTone(wave, start, span, layer)
  }
  if (reverse) wave.reverse()
  const release = 1 / Math.max(1, Math.min(length * 0.2, RATE * 0.021))
  for (let i = 0; i < length; i++)
    wave[i]! *= (hit.gain ?? 0.78) * Math.min(1, i / (RATE * 0.00052), (length - i - 1) * release)
  return wave
}

function addRoom(left: Float32Array, right: Float32Array, dry: Float32Array, amount: number) {
  const paths = [0.02743, 0.03311, 0.04271, 0.05117].map((seconds) => new Float32Array(Math.round(RATE * seconds)))
  const taps = [0, 0, 0, 0]
  const heads = [0, 0, 0, 0]
  const damping = 1 - Math.exp((-TAU * 4710) / RATE)
  for (let i = 0; i < dry.length; i++) {
    let sum = 0
    for (let j = 0; j < 4; j++) {
      taps[j]! += (paths[j]![heads[j]!]! - taps[j]!) * damping
      sum += taps[j]!
    }
    for (let j = 0; j < 4; j++) {
      paths[j]![heads[j]!] = 0.41 * amount * dry[i]! + 0.698 * (0.5 * sum - taps[j]!)
      heads[j] = (heads[j]! + 1) % paths[j]!.length
    }
    left[i]! += 0.71 * (taps[0]! + taps[2]!)
    right[i]! += 0.71 * (taps[1]! + taps[3]!)
  }
}

export function renderSound({ hits, loudness, room = 0, reverse }: SoundRecipe): Samples {
  const ms = Math.max(...hits.map((hit) => (hit.at ?? 0) + hit.ms)) + (room ? ROOM_MS : 0)
  const size = Math.round((ms / 1000) * RATE)
  const dry = new Float32Array(size)
  hits.forEach((hit, index) => {
    const start = Math.round(((hit.at ?? 0) / 1000) * RATE)
    const wave = drawHit(hit, (index + 1) * 7919, reverse)
    for (let i = 0; i < wave.length && start + i < size; i++) dry[start + i]! += wave[i]!
  })
  const left = dry.map((sample) => sample * Math.SQRT1_2)
  const right = left.slice()
  if (room) addRoom(left, right, dry, room)

  const window = Math.round(RATE * 0.02)
  let loudest = 0
  let peak = 0
  for (let start = 0; start < size; start += window) {
    let sum = 0
    for (let i = start; i < Math.min(size, start + window); i++) {
      sum += left[i]! ** 2 + right[i]! ** 2
      peak = Math.max(peak, Math.abs(left[i]!), Math.abs(right[i]!))
    }
    loudest = Math.max(loudest, Math.sqrt(sum / window / 2))
  }
  const gain = peak ? Math.min(loudness / loudest, 0.8 / peak) : 0
  for (let i = 0; i < size; i++) {
    const fade = Math.min(1, (size - i - 1) / (RATE * 0.012))
    left[i]! *= gain * fade
    right[i]! *= gain * fade
  }
  return { rate: RATE, left, right }
}

export function createSound(recipe: SoundRecipe): Sound {
  let samples: Samples | undefined
  let buffer: AudioBuffer | undefined
  const render = () => (samples ??= renderSound(recipe))
  const play = ({ gain = 1, pan = 0, semitones = 0, speed = 1, delay = 0 }: PlayOptions = {}) => {
    if (!enabled || !volume || typeof AudioContext === "undefined") return silent
    if (document.hidden || navigator.userActivation?.hasBeenActive === false) return silent
    context ??= new AudioContext({ latencyHint: "interactive" })
    if (context.state === "suspended") void context.resume()
    if (!buffer) {
      const { left, right, rate } = render()
      buffer = context.createBuffer(2, left.length, rate)
      buffer.copyToChannel(left, 0)
      buffer.copyToChannel(right, 1)
    }
    const audio = context
    const source = audio.createBufferSource()
    const level = audio.createGain()
    const place = audio.createStereoPanner()
    source.buffer = buffer
    source.playbackRate.value = speed * 2 ** (semitones / 12)
    level.gain.value = gain * volume
    place.pan.value = Math.max(-1, Math.min(1, pan))
    source.connect(level).connect(place).connect(audio.destination)
    source.start(audio.currentTime + delay / 1000)
    return () => {
      level.gain.setTargetAtTime(0, audio.currentTime, 0.02)
      source.stop(audio.currentTime + 0.12)
    }
  }
  return Object.assign(play, { samples: render })
}
