import { flip } from "./sodium-flip"
import { createSound, noteHz, type Layer } from "./sodium-sound"

const chime = (note: number): Layer[] => {
  const hz = noteHz(note)
  return [
    { hz, level: 0.6, decay: 4.6, attack: 2 },
    { hz: hz * 2.76, level: 0.2, span: 0.5, decay: 5.4 },
    { hz: hz * 5.4, level: 0.09, span: 0.2 },
    { hz: hz * 1.004, level: 0.22, decay: 3.8, attack: 9 },
  ]
}

export const arriveSounds = {
  here: createSound({
    hits: [
      { layers: chime(88), ms: 260, gain: 0.7 },
      { layers: chime(84), ms: 420, at: 118 },
    ],
    loudness: 0.055,
    room: 0.16,
  }),
}

export function arrive(row: HTMLElement, list: HTMLElement, insert: () => void) {
  row.setAttribute("data-arriving", "")
  row.setAttribute("data-arrived", "")
  const rows = Array.from(list.children, (el, i) => ({ el: el as HTMLElement, key: String(i) }))
  flip(rows, () => {
    for (const { el } of rows) el.removeAttribute("data-arriving")
    insert()
    return true
  })
}
