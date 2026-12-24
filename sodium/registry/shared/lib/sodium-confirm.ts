import { createSound, shift, tick } from "./sodium-sound"

export const confirmSounds = {
  done: createSound({
    hits: [
      { layers: shift(tick, -5), ms: 50, gain: 0.5 },
      { layers: shift(tick, 2), ms: 70, at: 70, gain: 0.8 },
    ],
    loudness: 0.07,
    room: 0.09,
  }),
}
