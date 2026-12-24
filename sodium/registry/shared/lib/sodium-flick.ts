import { click, createSound, shift, type Layer } from "./sodium-sound"

const lever: Layer[] = [
  { hz: 3330, level: 0.27, span: 0.15, at: 0.03, decay: 6, attack: 0.22 },
  ...click(723, 0.78),
  ...click(334, 0.91, 0.189),
  { noise: [2510, 9740], level: 0.37, span: 0.174, at: 0.31 },
]

export const flickSounds = {
  on: createSound({ hits: [{ layers: shift(lever, 3), ms: 75 }], loudness: 0.1, room: 0.03 }),
  off: createSound({ hits: [{ layers: shift(lever, -4), ms: 70 }], loudness: 0.075, room: 0.03 }),
}
