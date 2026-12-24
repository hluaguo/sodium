import { bar, createSound } from "./sodium-sound"

export const refuseSounds = {
  wrong: createSound({
    hits: [
      { layers: bar(52), ms: 120 },
      { layers: bar(51), ms: 170, at: 100 },
    ],
    loudness: 0.1,
    room: 0.03,
  }),
  right: createSound({
    hits: [
      { layers: bar(72), ms: 220, gain: 0.6 },
      { layers: bar(79), ms: 420, at: 85 },
    ],
    loudness: 0.08,
    room: 0.18,
  }),
}

export function refuse(field: HTMLElement) {
  field.removeAttribute("data-refused")
  void field.offsetWidth
  field.setAttribute("data-refused", "")
}
