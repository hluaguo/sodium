import { flip } from "./sodium-flip"
import { createSound, type Layer } from "./sodium-sound"

const swell = (level: number) => (u: number) => 4 * level * u * (1 - u)
const crinkles = Array.from({ length: 29 }, (_, i): Layer[] => {
  const at = ((i * 0.618034) % 1) * 0.88
  const level = (0.2 + 3.2 * at * (1 - at)) * 0.28
  const brightness = (i * 0.381966) % 1
  return [
    { noise: [692, 4458 + brightness * 4462], level, span: 0.018 + ((i * 0.27) % 1) * 0.073, at },
    ...(i % 4 ? [] : [{ hz: 165 + brightness * 457, level: level * 0.34, span: 0.092, at }]),
  ]
}).flat()
const paper: Layer[] = [
  { noise: [216, 1603], level: swell(0.21) },
  { noise: [1218, 8204], level: swell(0.21), span: 0.8, at: 0.065 },
  ...crinkles,
]

export const leaveSounds = {
  remove: createSound({ hits: [{ layers: paper, ms: 200 }], loudness: 0.07, room: 0.03 }),
  undo: createSound({ hits: [{ layers: paper, ms: 200 }], loudness: 0.07, room: 0.03, reverse: true }),
}

const rowsOf = (list: Element) => Array.from(list.children, (el, i) => ({ el: el as HTMLElement, key: String(i) }))
const change = (list: Element, update: () => void) =>
  flip(rowsOf(list), () => {
    update()
    return true
  })

export async function leave(row: HTMLElement, remove: () => void) {
  if (row.hasAttribute("data-leaving")) return
  row.setAttribute("data-leaving", "")
  await Promise.allSettled(row.getAnimations().map((animation) => animation.finished))
  if (row.parentElement) change(row.parentElement, remove)
}

export function comeBack(row: HTMLElement, list: HTMLElement, insert: () => void) {
  row.removeAttribute("data-leaving")
  row.setAttribute("data-returned", "")
  if (list.childElementCount) change(list, insert)
  else insert()
}
