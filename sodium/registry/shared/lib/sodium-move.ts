import { flip } from "./sodium-flip"
import { click, createSound, shift, tick } from "./sodium-sound"

export const moveSounds = {
  move: createSound({
    hits: [
      { layers: shift(tick, -9), ms: 50, gain: 0.35 },
      {
        layers: shift(
          [...click(491, 0.88), ...click(233, 0.91, 0.108), { hz: 131, level: 0.33, span: 0.81, at: 0.096 }],
          -2,
        ),
        ms: 120,
        at: 200,
        gain: 0.8,
      },
    ],
    loudness: 0.08,
    room: 0.09,
  }),
}

export function move(list: HTMLElement, reorder: () => void) {
  const rows = Array.from(list.children, (el, i) => ({ el: el as HTMLElement, key: String(i) }))
  flip(rows, () => {
    reorder()
    return true
  })
}
