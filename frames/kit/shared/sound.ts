import { clamp, TAU, type Cue, type Motion, type Sound, type Stem, type MusicBrief } from "./frame.ts"

import { arrange, brief, sceneBrief } from "./music.ts"

export type Stereo = { rate: number; left: Float32Array; right: Float32Array }

// Natural duration in seconds, MIDI reference, room send, optional stereo travel.
const voices: Record<Sound, [seconds: number, note: number, room: number, travel?: number]> = {
  marimba: [1.04, 65, .27],
  sub: [.54, 34, .016],
  organ: [1.46, 60, .22],
  flute: [1.04, 72, .33],
  reed: [.69, 60, .18],
  brass: [.87, 60, .29],
  strings: [1.9, 60, .47],
  saw: [.43, 57, .12],
  shaker: [.135, 80, .13],
  conga: [.395, 52, .14],
  clap: [.35, 64, .25],
  tick: [0.086, 84, 0.09],
  press: [0.172, 60, 0.09],
  pop: [0.235, 72, 0.16],
  paper: [0.305, 60, 0.09, 0.69],
  sweep: [0.495, 60, 0.21, 1.31],
  rise: [0.628, 60, 0.28, 0.38],
  impact: [0.535, 36, 0.18],
  chord: [1.22, 55, 0.36],
  bell: [1.13, 79, 0.34],
  rewind: [0.52, 60, 0.12, -0.76],
  switch: [0.097, 60, 0.07],
  shutter: [0.209, 60, 0.1],
  latch: [0.254, 60, 0.1],
  gear: [0.08, 60, 0.06],
  motor: [0.921, 60, 0.08],
  glass: [1.15, 76, 0.34],
  coin: [0.771, 71, 0.23],
  brush: [0.37, 60, 0.08, 0.77],
  fold: [0.319, 60, 0.08, 0.32],
  tear: [0.39, 60, 0.07, 0.79],
  roll: [0.624, 60, 0.11, 0.54],
  drop: [0.302, 72, 0.25],
  fizz: [0.758, 60, 0.14, 0.37],
  static: [0.253, 60, 0.03, -0.35],
  dust: [0.873, 72, 0.44, 0.82],
  pluck: [1.28, 57, 0.2],
  fuzz: [1.37, 57, 0.23],
  keys: [1.37, 60, 0.29],
  bass: [0.394, 36, 0.055],
  pad: [2, 60, 0.47],
  arcade: [0.182, 72, 0.09],
  kick: [0.36, 35, 0.038],
  snare: [0.261, 50, 0.13],
  hat: [0.094, 84, 0.08],
}

// A small periodic table keeps long polyphonic cues inexpensive to render.
const table = Float32Array.from({ length: 8193 }, (_, i) => Math.sin((TAU * i) / 8192))
function sine(cycles: number) {
  const index = cycles * 8192
  const lo = Math.floor(index)
  const i = lo & 8191
  return table[i] + (table[i + 1] - table[i]) * (index - lo)
}

function voice(cue: Cue, rate: number, duration: number, capacity: number, seed: number) {
  const n = Math.max(1, Math.round(duration * rate))
  const wave = new Float32Array(Math.min(n, capacity))
  const reference = voices[cue.sound][1]
  const root = 440 * 2 ** ((reference - 69) / 12)
  const pitch = 2 ** (clamp((cue.pitch ?? 0) + (cue.note ?? reference) - reference, -72, 72) / 12)
  const frequency = root * pitch
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }

  // Spans and offsets are local fractions, so a cut can stretch the foley as one object.
  function tone(hz: number, level: number, span = 1, offset = 0, decay = 5.8, attack = 0.0015) {
    const step = (hz * pitch) / rate
    if (step >= 0.47) return
    const start = Math.round(offset * n)
    const length = Math.max(1, Math.round(span * n))
    const count = Math.min(wave.length - start, length)
    const fall = Math.exp(-decay / length)
    const ramp = 1 / Math.max(1, attack * rate)
    const tail = 1 / Math.max(1, Math.min(rate * 0.023, length * 0.22))
    let amp = level
    for (let i = 0; i < count; i++) {
      wave[start + i] += amp * sine(i * step) * Math.min(1, i * ramp, (length - i) * tail)
      amp *= fall
    }
  }

  function band(lo: number, hi: number, level: number, span = 1, offset = 0, swish = false) {
    const start = Math.round(offset * n)
    const length = Math.max(1, Math.round(span * n))
    const count = Math.min(wave.length - start, length)
    const low = 1 - Math.exp((-TAU * lo * pitch) / rate)
    const high = 1 - Math.exp((-TAU * hi * pitch) / rate)
    const gain = level * Math.min(3.1, Math.sqrt((0.106 * rate) / Math.max(80, (hi - lo) * pitch)))
    let bass = 0,
      treble = 0
    const fall = Math.exp(-6.4 / length)
    let amp = 1
    for (let i = 0; i < count; i++) {
      const white = random() * 2 - 1
      bass += (white - bass) * low
      treble += (white - treble) * high
      const u = i / length
      wave[start + i] += (treble - bass) * gain * (swish ? 4 * u * (1 - u) : amp)
      amp *= fall
    }
  }

  function detent(time: number, level: number, hz: number) {
    tone(hz, 0.53 * level, 0.38, time)
    tone(hz * 1.94, 0.28 * level, 0.148, time)
    tone(hz * 4.22, 0.19 * level, 0.068, time, 6, 0.00021)
    band(730, 8170, 0.74 * level, 0.067, time)
    band(116, 1720, 0.51 * level, 0.24, time)
  }

  function glide(start: number, end: number, level: number, rateOfFall: number, decay: number) {
    let phase = 0
    let delta = ((start - end) * pitch) / rate
    const base = (end * pitch) / rate
    const bend = Math.exp(-rateOfFall / n)
    const release = Math.exp(-decay / n)
    for (let i = 0; i < wave.length; i++) {
      phase += base + delta
      delta *= bend
      wave[i] += (sine(phase) + 0.17 * sine(phase * 2.003)) * level
      level *= release
    }
  }

  switch (cue.sound) {
    case "marimba":
      // A cut wooden bar has two short, high modes just above the fourth and tenth harmonics.
      tone(root, 0.86, 1, 0, 4.3, .0029)
      tone(root * 4.007, .22, .39, 0, 5.6)
      tone(root * 10.066, .115, .19)
      tone(root * 2.004, .12, .48)
      band(747, 3348, .24, .055)
      break
    case "sub":
      tone(root, .91, 1, 0, .61, .007)
      tone(root * 2, .24, .92, 0, 1.73)
      tone(root * 3, .076, .54)
      break
    case "organ":
      // Drawbar registrations, a short key click and a rotating amplitude shadow.
      for (const [multiple, level] of [[.5,.16],[1,.5],[1.5,.115],[2,.195],[3,.13],[4,.079],[6,.022]]) {
        tone(root*multiple,level,1,0,.23,.012)
      }
      tone(root*3.012,.21,.38)
      band(937,4871,.14,.012)
      for (let i=0;i<wave.length;i++) wave[i]*=.88+.12*sine(i*5.6/rate)
      break
    case "reed":
    case "flute": {
      // Breath pressure changes the pitch and the strength of the upper partials together.
      const open=cue.sound==="flute"
      const wobble=4.65+random()*.8
      const phaseOffset=random()
      let phase=0
      for(let i=0;i<wave.length;i++){
        const t=i/rate, u=i/n
        const vibrato=sine(t*wobble+phaseOffset)*clamp(t*4)
        const breath=clamp(t*(open?16:41))*clamp((1-u)*5.2)
        phase+=frequency/rate*(1+.004*vibrato-.021*(1-breath))
        const air=sine(2*phase)*(.083+.027*vibrato)
        const wood=sine(phase*3)*.286+sine(phase*5)*.099+sine(phase*7)*.043
        wave[i]=(sine(phase)*.69+(open?air:.74*wood)*breath)*breath*(.9+.1*vibrato)
      }
      band(980,3744,open?.15:.047,.41)
      break
    }
    case "strings":
    case "brass":
    case "saw": {
      // Detuned sections share a changing harmonic envelope. Restrict the brightest
      // section to partials within the output band, even in a high register.
      const strings=cue.sound==="strings", horn=cue.sound==="brass"
      const partials=Math.min(strings?8:14,Math.floor(rate*.44/(frequency*1.01)))
      const bend=horn?.023:strings?.006:.001
      const attack=strings?.14:horn?.057:.012
      let a=random()*.5, b=random()*.5, d=random()*.5
      for(let i=0;i<wave.length;i++){
        const t=i/rate, u=i/n
        const force=clamp(t/Math.min(attack,duration*.24))*clamp((1-u)*(strings?4:9))
        const phase=frequency/rate*(1-bend*(1-force)+.0028*sine(4.73*t)*clamp(4*t))
        a+=phase
        b+=phase*(1.0047+.0012*sine(1.82*t))
        d+=phase*(.9939+.0018*sine(2.38*t))
        const open=horn?.37+.55*force*(1-.71*u):strings?.77:.93-.54*u
        let gain=.5, note=0
        for(let k=1;k<=partials;k++){
          note+=(sine(a*k)+.71*sine(b*k)+.41*sine(d*k))*gain/k
          gain*=open
        }
        wave[i]=note*force*(horn?.72:strings?.52:.65)
      }
      if(strings)band(1852,5122,.052,1,0,true)
      break
    }
    case "shaker":
      for(let i=0;i<23;i++) {
        const at=random()*.87
        band(2674+random()*1350,10500,.142*(1-at),.11,at,true)
      }
      break
    case "conga":
      glide(283,171,.79,39,5.3)
      tone(321,.337,.69,0,5.8)
      tone(431,.112,.74)
      band(1485,3548,.49,.037)
      break
    case "clap":
      for(const start of [0,.034,.057,.092]){
        band(744,7280,.52,.13,start)
        band(453,1543,.31,.15,start)
      }
      band(737,5940,.39,.84,.144)
      break
    case "tick":
      tone(2330, 0.41, 0.51, 0, 6, 0.00018)
      tone(1127, 0.46)
      band(848, 8280, 0.42, 0.17)
      break
    case "switch":
      tone(3330, 0.27, 0.15, 0.03, 6, 0.00022)
      detent(0, 0.78, 723)
      detent(0.189, 0.91, 334)
      band(2510, 9740, 0.37, 0.174, 0.31)
      break
    case "press":
      detent(0, 0.88, 491)
      detent(0.108, 0.91, 233)
      tone(131, 0.33, 0.81, 0.096)
      break
    case "shutter":
      detent(0, 0.77, 813)
      detent(0.082, 0.64, 506)
      band(493, 3040, 0.29, 0.44, 0.073, true)
      detent(0.449, 1, 283)
      band(2030, 9245, 0.53, 0.07, 0.37)
      band(280, 1452, 0.45, 0.14, 0.452)
      detent(0.537, 0.42, 687)
      tone(118, 0.17, 0.459, 0.441)
      break
    case "latch":
      detent(0, 0.62, 587)
      band(312, 1192, 0.18, 0.41, 0.01, true)
      detent(0.291, 1.12, 217)
      tone(131, 0.39, 0.69, 0.276)
      tone(1268, 0.12, 0.53, 0.346)
      break
    case "gear":
      tone(1270, 0.38, 0.63)
      tone(2860, 0.21, 0.59, 0.01)
      tone(450, 0.27, 0.94, 0.033)
      band(1070, 7413, 0.63, 0.14)
      break
    case "pop":
      glide(672, 312, 0.76, 12.6, 7.1)
      band(795, 4421, 0.42, 0.06)
      break
    case "drop":
      glide(343, 1209, 0.7, 7.2, 7.6)
      tone(959, 0.14, 0.61, 0.256)
      tone(523, 0.13, 0.34, 0.061)
      band(1830, 4918, 0.16, 0.16)
      break
    case "brush":
      band(81, 747, 0.41, 0.97, 0, true)
      band(241, 1953, 0.17, 0.6, 0.273, true)
      for (let i = 0; i < 9; i++) band(1441, 4096, 0.047, 0.087, 0.18 + i * 0.065, true)
      break
    case "paper":
    case "fold":
    case "tear": {
      const rip = cue.sound === "tear"
      const crease = cue.sound === "fold"
      band(257, 1906, rip ? 0.33 : 0.21, 1, 0, true)
      band(1449, 9756, rip ? 0.32 : 0.21, 0.8, 0.065, true)
      const grains = rip ? 115 : crease ? 22 : 29
      for (let i = 0; i < grains; i++) {
        const time = random() * 0.88
        const scale = (0.2 + 3.2 * time * (1 - time)) * (rip ? 0.49 : 0.28)
        band(823, 5301 + random() * 5306, scale, 0.018 + random() * 0.073, time)
        if (i % 4 === 0) tone(196 + random() * 543, scale * 0.34, 0.092, time)
      }
      if (rip) {
        // Fibres let go in small, uneven bursts as tension builds up again.
        for (let i = 0; i < 17; i++) {
          const at = (i + random() * 0.5) * 0.05
          const strength = 0.4 + 0.51 * random()
          band(211, 2947, strength * 0.57, 0.048, at)
          tone(165 + 328 * random(), strength * 0.32, 0.07, at)
        }
        for (let i = 0; i < wave.length; i++) {
          const t = i / n
          wave[i] *= 0.38 + Math.abs(sine(7.5 * t + 0.07 * sine(t * 3)))
        }
      }
      if (crease) {
        band(90, 1165, 0.76, 0.27, 0.537)
        band(890, 6470, 0.58, 0.08, 0.539)
        tone(134, 0.54, 0.315, 0.53)
      }
      break
    }
    case "roll":
    case "motor": {
      const paper = cue.sound === "roll"
      band(76, paper ? 1077 : 664, paper ? 0.29 : 0.168, 1, 0, true)
      band(980, paper ? 6710 : 3273, paper ? 0.17 : 0.072, 0.924, 0.053, true)
      let phase = 0
      for (let i = 0; i < wave.length; i++) {
        const u = i / n
        const a = clamp(Math.min(u * 8, (1 - u) * 10))
        const rotation = 1 - 0.47 * (1 - a)
        phase += ((paper ? 84 : 97) * pitch * rotation) / rate
        const hum = sine(phase) + 0.41 * sine(phase * 2.003) + 0.34 * sine(phase * 4.103)
        wave[i] += hum * a * (0.139 + 0.063 * sine(phase * 0.107)) * (paper ? 0.68 : 1)
      }
      const clicks = Math.min(88, Math.ceil(duration * (paper ? 17 : 6)))
      for (let i = 0; i < clicks; i++) detent((0.89 * i) / clicks, paper ? 0.213 : 0.091, 413 + random() * 44)
      break
    }
    case "sweep":
    case "rise":
    case "rewind": {
      const rise = cue.sound === "rise"
      const back = cue.sound === "rewind"
      band(93, 783, 0.34, 0.911, 0.052, true)
      band(661, 3499, rise ? 0.41 : 0.28, 0.74, rise ? 0.25 : 0.09, true)
      let phase = 0
      for (let i = 0; i < wave.length; i++) {
        const t = i / n
        const arc = sine(0.5 * t)
        const speed = back ? 144 + 717 * (1 - t) ** 2 : rise ? 97 + 406 * t * t : 189 - 118 * t
        phase += (speed * pitch) / rate
        const level = back ? 0.263 * arc : rise ? 0.42 * t * t * clamp((1 - t) * 9) : 0.232 * arc ** 3
        wave[i] += level * (sine(phase) + 0.22 * sine(phase * 2.01))
      }
      break
    }
    case "static": {
      band(62, 11333, 0.44, 0.99, 0, true)
      for (let i = 0; i < 18; i++) band(2311, 10647, 0.37, 0.057, 0.05 * i)
      for (let i = 0; i < wave.length; i++) {
        const t = (i / rate) * pitch
        wave[i] += (sine(t * 59) + 0.24 * sine(t * 589)) * 0.239 * (sine(t * 12) > 0 ? 0.32 : 1) * sine((i / n) * 0.5)
      }
      break
    }
    case "fizz":
    case "dust": {
      const dust = cue.sound === "dust"
      band(dust ? 1213 : 2990, dust ? 4914 : 12773, dust ? 0.149 : 0.31, 1, 0, true)
      const grains = dust ? 52 : 242
      for (let i = 0; i < grains; i++) {
        const time = random() * 0.858
        const hz = dust ? root * 2 ** ([0, 4, 7, 12, 14, 19, 24, 31][i % 8] / 12) : 1390 + random() * 8609
        const amp = (0.12 + 2.96 * time * (1 - time)) * (0.025 + random() * (dust ? 0.104 : 0.055))
        tone(hz, amp, (dust ? 0.048 : 0.008) + random() * (dust ? 0.276 : 0.035), time)
      }
      break
    }
    case "impact":
    case "kick": {
      const kick = cue.sound === "kick"
      glide(kick ? 192 : 159, root, kick ? 0.98 : 0.83, 42, kick ? 4.85 : 5.4)
      band(144, 1187, kick ? 0.32 : 0.75, 0.221)
      band(1352, 7514, kick ? 0.26 : 0.51, 0.048)
      if (!kick) tone(294, 0.24, 0.258)
      break
    }
    case "snare":
      tone(186, 0.57, 0.47)
      tone(331, 0.28, 0.338)
      band(1010, 8415, 0.92, 0.953, 0.007)
      band(291, 3090, 0.47, 0.287)
      break
    case "hat":
      band(5294, 16562, 0.91)
      band(4397, 12866, 0.34, 0.369)
      for (const f of [3991, 5350, 6318, 8190, 8903]) tone(f, 0.088, 0.79)
      break
    case "glass":
      tone(root, 0.43)
      tone(root * 1.006, 0.181, 0.952)
      tone(root * 6.34, 0.051, 0.136, 0.011)
      tone(root * 2.769, 0.157, 0.54)
      tone(root * 4.676, 0.107, 0.283)
      band(1843, 8233, 0.31, 0.014)
      break
    case "coin":
      for (const [delay, amplitude] of [
        [0, 1],
        [0.145, 0.58],
        [0.225, 0.31],
        [0.269, 0.27],
        [0.299, 0.13],
      ]) {
        tone(root * 2.13, 0.19 * amplitude, 0.66, delay)
        tone(root * 7.12, 0.158 * amplitude, 0.28, delay)
        tone(root * 10.843, 0.113 * amplitude, 0.233, delay)
        tone(root * 3.857, 0.144 * amplitude, 0.383, delay)
        tone(root * 5.195, 0.116 * amplitude, 0.211, delay)
        band(1031, 6504, 0.79 * amplitude, 0.044, delay)
      }
      break
    case "bell":
      tone(root, 0.51, 1, 0, 4.6)
      tone(root * 1.498, 0.19, 0.89, 0, 4.3)
      tone(root * 4.006, 0.127, 0.316)
      break
    case "chord":
      for (const [i, note] of [0, 7, 14, 16, 24].entries()) {
        tone(root * 2 ** (note / 12), 0.24 - 0.024 * i, 0.94, 0.009 * i, 3.36, 0.011)
      }
      break
    case "keys":
      tone(root, 0.68, 1, 0, 3.74, 0.004)
      tone(root * 2.004, 0.144, 0.74, 0, 4.2, 0.003)
      tone(root * 3.019, 0.127, 0.504, 0.001, 4.5, 0.002)
      tone(root * 5.994, 0.071, 0.21, 0, 4.6, 0.001)
      band(523, 3025, 0.164, 0.021)
      break
    case "pad":
      for (let i = 0; i < wave.length; i++) {
        const t = (i / rate) * frequency
        const u = i / n
        const amp = clamp(u * 5.7) * clamp((1 - u) * 3.6)
        wave[i] +=
          (sine(t) * 0.442 + sine(t * 1.0042) * 0.208 + sine(t * 2.0011) * 0.127 + sine(t * 2.995) * 0.052) * amp
      }
      break
    case "bass":
      tone(root, 0.81, 1, 0, 1.85, 0.004)
      tone(root * 2, 0.245, 0.86, 0, 3.61, 0.004)
      tone(root * 3, 0.151, 0.74)
      tone(root * 5, 0.066, 0.421)
      break
    case "arcade":
      for (let i = 1; i <= 13; i += 2) tone(root * i, 0.67 / i, 0.992, 0, 2.65, 0.00061)
      break
    case "pluck":
    case "fuzz": {
      // Excite a stretched string. A fractional delay keeps each fret in tune;
      // the loop filter absorbs upper partials faster than the fundamental.
      const fuzz = cue.sound === "fuzz"
      const period = clamp(rate / frequency, 3, rate / 20)
      const damp = fuzz ? 0.14 : 0.27
      const size = Math.floor(period - damp)
      const blend = period - damp - size
      const wire = new Float32Array(size + 1)
      const strike = 0.18 + random() * 0.14
      let mean = 0
      for (let i = 0; i < wire.length; i++) {
        const u = i / wire.length
        const shape = u < strike ? u / strike : (1 - u) / (1 - strike)
        wire[i] = (shape - 0.5) * 1.31 + (random() - 0.5) * 0.217
        mean += wire[i]
      }
      for (let i = 0; i < wire.length; i++) wire[i] -= mean / wire.length
      const feedback = Math.exp((-(fuzz ? 2.28 : 3.38) * period) / n)
      const pickup = Math.floor(0.22 * period)
      const cabinet = 1 - Math.exp((-TAU * (fuzz ? 3894 : 7824)) / rate)
      const cut = 1 - Math.exp((-TAU * 31) / rate)
      let previous = 0,
        amp = 0,
        dc = 0
      for (let i = 0; i < wave.length; i++) {
        const j = i % wire.length
        const next = wire[(j + 1) % wire.length]
        const tap = wire[j] * blend + next * (1 - blend)
        const value = tap * (1 - damp) + previous * damp
        previous = tap
        const dry = value - 0.6 * wire[(j + pickup) % wire.length]
        wire[j] = value * feedback
        const drive = dry * 5.9
        const signal = fuzz ? (drive / (1 + Math.abs(drive))) * 0.65 : dry
        amp += cabinet * (signal - amp)
        dc += cut * (amp - dc)
        wave[i] += (amp - dc) * clamp((1 - i / n) * (fuzz ? 4.6 : 3.1))
      }
      break
    }
  }
  return wave
}

/** Sweep at a constant number of semitones per second. The integral of
 * the instantaneous playback rate tells us both how much source to make
 * and where each output sample should read. Keep the picture length fixed. */
function articulation(cue:Cue,rate:number,duration:number,capacity:number,seed:number) {
  const distance=clamp(cue.bend??0,-36,36)*Math.LN2/12
  if(Math.abs(distance)<1e-6){
    const raw=voice(cue,rate,duration,capacity,seed)
    return cue.reverse?raw.reverse():raw
  }
  const length=Math.max(1,Math.round(rate*duration))
  const extent=Math.expm1(distance)/distance
  const count=Math.min(length,capacity)
  const samples=Math.ceil(length*Math.expm1(distance*count/length)/distance)+2
  const input=voice(cue,rate,duration*extent,samples,seed)
  const output=new Float32Array(count)
  for(let i=0;i<count;i++){
    const at=length*Math.expm1(distance*i/length)/distance
    const left=Math.floor(at)
    const a=input[left]??0,b=input[left+1]??a
    output[cue.reverse?count-i-1:i]=a+(b-a)*(at-left)
  }
  return output
}

// A feedback matrix shares late reflections across four unequal acoustic paths.
// The direct signal stays precisely where its pan places it.
function space(track: Stereo, send: Float32Array) {
  const { left, right, rate } = track
  const lengths = [0.02743, 0.03311, 0.04271, 0.05117].map((s) => Math.max(1, Math.round(rate * s)))
  const paths = lengths.map((n) => new Float32Array(n))
  const taps = [0, 0, 0, 0]
  const head = [0, 0, 0, 0]
  const damping = 1 - Math.exp((-TAU * 4710) / rate)
  for (let i = 0; i < send.length; i++) {
    let sum = 0
    for (let j = 0; j < 4; j++) {
      taps[j] += (paths[j][head[j]] - taps[j]) * damping
      sum += taps[j]
    }
    const input = 0.41 * send[i]
    for (let j = 0; j < 4; j++) {
      paths[j][head[j]] = input + 0.698 * (0.5 * sum - taps[j])
      if (++head[j] === lengths[j]) head[j] = 0
    }
    left[i] += 0.71 * (taps[0] + taps[2])
    right[i] += 0.71 * (taps[1] + taps[3])
  }
}

type Score = Pick<Motion,"duration"|"cues"|"music"|"chapters"> & Partial<Pick<Motion,"name"|"samples">> & { bpm?:number }
export type Mix = {
  /** One or more compositional rules. Leave empty to use the original cues. */
  rules?: readonly Motion[]
  plan?: Partial<MusicBrief>
  /** Music and production sound levels, from zero to one. */
  level?: number
  effects?: number
  /** Solo or omit instruments in a music track. */
  stems?: readonly Stem[]
}

const instruments = new Set<Sound>([
  "pluck","fuzz","keys","bass","pad","arcade","kick","snare","hat","chord",
  "marimba","reed","brass","strings","organ","sub","shaker","conga","clap","flute","saw",
])
export const isMusic = (cue: Cue) => !!cue.stem || instruments.has(cue.sound)

function peakGain({left,right}:Stereo) {
  let peak=.89
  for(let i=0;i<left.length;i++) peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]))
  return .89/peak
}

function render(motion:Score, rate:number, include:(cue:Cue)=>number):Stereo {
  const length = Math.round(motion.duration * rate)
  // Render past the last bar, including late reflections, then fold those
  // samples onto the downbeat. Each tail stays continuous across the loop.
  const overlap = motion.bpm
    ? Math.ceil(rate*(1.4+motion.cues.reduce((max,c)=>Math.max(max,(c.length??voices[c.sound][0])-motion.duration*(1-c.at)),0))) : 0
  const size=length+overlap
  const track = { rate, left: new Float32Array(size), right: new Float32Array(size) }
  let send: Float32Array | undefined
  for (const [i, cue] of motion.cues.entries()) {
    const amount=include(cue)
    if(!amount)continue
    const [natural, , wet, travel = 0] = voices[cue.sound]
    const first = Math.round(clamp(cue.at) * length)
    const duration = cue.length ?? natural / 2 ** (clamp(cue.pitch ?? 0, -48, 48) / 24)
    const gain = amount * 0.69 * clamp(cue.gain ?? 0.78, 0, 2)
    if (first >= size || duration <= 0 || gain === 0) continue
    const wave = articulation(cue, rate, duration, size - first, (i + 1) * 7919)
    const room = clamp(cue.room ?? wet)
    if (room && !send) send = new Float32Array(size)
    const moving = cue.endPan === undefined ? travel : 0
    const from = clamp((cue.pan ?? 0) - moving * 0.5, -1, 1)
    const to = clamp(cue.endPan ?? (cue.pan ?? 0) + moving * 0.5, -1, 1)
    const travelRate = (to - from) / (rate * duration)
    const attack = 1 / Math.max(1, rate * 0.00052)
    const release = 1 / Math.max(1, Math.min(wave.length * 0.2, rate * 0.021))
    for (let j = 0; j < wave.length; j++) {
      const pan = from + j * travelRate
      const sample = wave[j] * gain * Math.min(1, j * attack, (wave.length - j - 1) * release)
      track.left[first + j] += sample * Math.sqrt((1 - pan) * 0.5)
      track.right[first + j] += sample * Math.sqrt((1 + pan) * 0.5)
      if (send) send[first + j] += sample * room
    }
  }
  if (send) space(track, send)
  for(let i=length;i<size;i++){
    track.left[i%length]+=track.left[i]
    track.right[i%length]+=track.right[i]
  }
  return {rate,left:track.left.subarray(0,length),right:track.right.subarray(0,length)}
}

function musicLoop(motion:Score,rate:number,stems?:readonly Stem[]) {
  const full=render(motion,rate,()=>1)
  const scale=peakGain(full)
  // Keep the same master gain and random seeds for every solo. The exported
  // stems can be stacked at unity gain to recover the original mix.
  const track=stems?render(motion,rate,cue=>stems.includes(cue.stem??"texture")?1:0):full
  for(let i=0;i<track.left.length;i++){
    track.left[i]*=scale
    track.right[i]*=scale
  }
  return track
}

export function musicFor(motion:Score,mix:Mix={}) {
  if(motion.music){
    const plan=brief({duration:motion.duration,...mix.plan})
    return arrange(plan,[{name:motion.name??"Rule",music:motion.music},...mix.rules??[]])
  }
  if(!mix.rules?.length)return
  const plan=sceneBrief({...motion,samples:motion.samples??[]},mix.plan)
  return arrange(plan,mix.rules)
}

export function score(motion:Score,rate=48000,mix:Mix={}):Stereo {
  const level=clamp(mix.level??(mix.rules?.length ? .57 : 1))
  const effects=clamp(mix.effects??1)
  const generated=musicFor(motion,mix)
  if(motion.music||motion.bpm){
    const sound=musicLoop(generated??motion,rate,mix.stems)
    if(level!==1)for(let i=0;i<sound.left.length;i++){
      sound.left[i]*=level
      sound.right[i]*=level
    }
    return sound
  }
  const track=render(motion,rate,cue=>{
    if(mix.stems&&(!cue.stem||!mix.stems.includes(cue.stem)))return 0
    return isMusic(cue)?(generated?0:level):effects
  })
  const length=track.left.length
  if(generated && level){
    const bed=musicLoop(generated,rate,mix.stems)
    const fade=Math.min(.12*rate,length*.16)
    for(let i=0;i<length;i++){
      const gain=level*Math.min(1,i/(rate*.004),(length-i-1)/fade)
      track.left[i]+=bed.left[i]*gain
      track.right[i]+=bed.right[i]*gain
    }
  }
  const gain=peakGain(track)
  const tail = 1 / Math.max(1, rate * 0.012)
  for (let i = 0; i < length; i++) {
    const envelope = gain * Math.min(1, (length - i - 1) * tail)
    track.left[i] *= envelope
    track.right[i] *= envelope
  }
  return track
}

export function waveFile(track: Stereo) {
  const size = track.left.length * 4
  const data = new Uint8Array(44 + size)
  const view = new DataView(data.buffer)
  const ascii = (pos: number, label: string) => data.set(new TextEncoder().encode(label), pos)
  ascii(0, "RIFF")
  view.setUint32(4, size + 36, true)
  ascii(8, "WAVEfmt ")
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 2, true)
  view.setUint32(24, track.rate, true)
  view.setUint32(28, track.rate * 4, true)
  view.setUint16(32, 4, true)
  view.setUint16(34, 16, true)
  ascii(36, "data")
  view.setUint32(40, size, true)
  for (let i = 0; i < track.left.length; i++) {
    view.setInt16(44 + i * 4, Math.round(clamp(track.left[i], -1, 1) * 32767), true)
    view.setInt16(46 + i * 4, Math.round(clamp(track.right[i], -1, 1) * 32767), true)
  }
  return data
}

export function soundTrack(motion: Motion, audio: AudioContext, mix: Mix = {}) {
  let buffer: AudioBuffer | undefined
  let playing: { node: AudioBufferSourceNode; level: GainNode } | undefined
  function stop() {
    if (!playing) return
    const { node, level } = playing
    const now = audio.currentTime
    level.gain.cancelScheduledValues(now)
    level.gain.setValueAtTime(level.gain.value, now)
    level.gain.linearRampToValueAtTime(0, now + 0.006)
    node.stop(now + 0.007)
    playing = undefined
  }
  function play(progress: number, speed = 1, loop = false) {
    stop()
    if (!buffer) {
      const track = score(motion, 48000, mix)
      buffer = audio.createBuffer(2, track.left.length, track.rate)
      buffer.getChannelData(0).set(track.left)
      buffer.getChannelData(1).set(track.right)
    }
    const node = audio.createBufferSource()
    const level = audio.createGain()
    node.buffer = buffer
    node.loop = loop
    node.playbackRate.value = speed
    level.gain.setValueAtTime(0, audio.currentTime)
    level.gain.linearRampToValueAtTime(1, audio.currentTime + 0.002)
    node.connect(level)
    level.connect(audio.destination)
    node.onended = () => {
      node.disconnect()
      level.disconnect()
      if (playing?.node === node) playing = undefined
    }
    node.start(0, clamp(progress) * motion.duration)
    playing = { node, level }
  }
  return { play, stop }
}
