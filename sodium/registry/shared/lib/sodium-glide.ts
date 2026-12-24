import { bar, createSound } from "./sodium-sound"

const note = createSound({ hits: [{ layers: bar(72), ms: 130 }], loudness: 0.06, room: 0.05 })

export const glideSounds = {
  select: (index: number, count: number) =>
    note({ semitones: index * 2, pan: count > 1 ? (index / (count - 1) - 0.5) * 0.6 : 0 }),
  note,
}
