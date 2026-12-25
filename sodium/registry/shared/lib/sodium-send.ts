import { flip } from "./sodium-flip"
import { createSound, type Layer } from "./sodium-sound"

const swell = (level: number) => (u: number) => 4 * level * u * (1 - u)
const rush = Array.from({ length: 6 }, (_, i): Layer => {
  const low = 380 * 1.55 ** i
  return { noise: [low, low * 2.1], level: swell(0.3 + i * 0.07), at: i * 0.1, span: 0.42 }
})

export const sendSounds = {
  away: createSound({
    hits: [
      {
        layers: [
          ...rush,
          { hz: (u) => 310 + 900 * u * u, level: (u) => 0.34 * Math.sin(Math.PI * u) ** 2, span: 0.86 },
        ],
        ms: 190,
      },
    ],
    loudness: 0.06,
    room: 0.06,
  }),
}

const throwFrom = (bubble: HTMLElement, x: number, y: number) => {
  bubble.removeAttribute("data-sent")
  const { left, top } = bubble.getBoundingClientRect()
  bubble.style.setProperty("--send-x", x - left + "px")
  bubble.style.setProperty("--send-y", y - top + "px")
  bubble.setAttribute("data-sent", "")
}

export function send(from: HTMLElement, list: HTMLElement, append: () => HTMLElement) {
  const start = from.getBoundingClientRect()
  const rows = Array.from(list.children, (el, i) => ({ el: el as HTMLElement, key: String(i) }))
  const flying = rows
    .filter(({ el }) => el.getAnimations().some((animation) => "animationName" in animation))
    .map(({ el }) => ({ el, at: el.getBoundingClientRect() }))
  const resting = rows.filter(({ el }) => !flying.some((bubble) => bubble.el === el))
  const add = () => {
    const bubble = append()
    throwFrom(bubble, start.left, start.top + (start.height - bubble.offsetHeight) / 2)
    for (const { el, at } of flying) throwFrom(el, at.left, at.top)
    return true
  }
  if (resting.length) flip(resting, add)
  else add()
}
