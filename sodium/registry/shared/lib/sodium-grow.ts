import { createSound, type Layer } from "./sodium-sound"

const bubble = (hz: (u: number) => number, decay: number, ratio: number): Layer[] => [
  { hz, level: (u) => 0.76 * Math.exp(-decay * u) },
  { hz: (u) => hz(u) * 2.003, level: (u) => 0.13 * Math.exp(-decay * u) },
  { noise: [795 * ratio, 4421 * ratio], level: 0.42, span: 0.06 },
]

export const growSounds = {
  open: createSound({
    hits: [{ layers: bubble((u) => (234 + 270 * Math.exp(-11 * u)) * 1.335 ** u, 6.2, 0.75), ms: 110 }],
    loudness: 0.075,
    room: 0.06,
  }),
  close: createSound({
    hits: [{ layers: bubble((u) => 186 + 214 * Math.exp(-12.6 * u), 7.1, 0.6), ms: 70 }],
    loudness: 0.045,
    room: 0.03,
  }),
}
