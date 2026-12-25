import { createSound, shift, type Layer } from "./sodium-sound"

const swell = (level: number) => (u: number) => 4 * level * u * (1 - u)
const page: Layer[] = [
  { noise: [2600, 9200], level: 0.34, span: 0.05 },
  { noise: [1500, 6800], level: swell(0.34), span: 0.5, at: 0.02 },
  { noise: [620, 3400], level: swell(0.5), span: 0.56, at: 0.2 },
  { noise: [240, 1300], level: 0.95, span: 0.16, at: 0.78 },
  { hz: 176, level: 0.4, span: 0.18, at: 0.78 },
]

export const turnSounds = {
  next: createSound({ hits: [{ layers: page, ms: 330 }], loudness: 0.06, room: 0.05 }),
  back: createSound({ hits: [{ layers: shift(page, -5), ms: 280 }], loudness: 0.05, room: 0.05 }),
}

export function turnTo(book: HTMLElement, index: number) {
  const pages = [...book.children] as HTMLElement[]
  pages.forEach((page, i) => {
    page.style.zIndex = String(pages.length - i)
    page.toggleAttribute("data-turned", i < index)
    page.inert = i !== index
  })
}
