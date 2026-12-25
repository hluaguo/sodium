import { flip } from "./sodium-flip"
import { createSound, noteHz, type Hit } from "./sodium-sound"

const pat = (hz: number, at: number, gain: number): Hit => ({
  layers: [
    { hz, level: 0.5, span: 0.6, decay: 7 },
    { noise: [320, 2100], level: 0.5, span: 0.3 },
  ],
  ms: 36,
  at,
  gain,
})
const hum = (note: number, bend: number, ms: number, at: number, gain: number): Hit => {
  const hz = (u: number) => noteHz(note + bend * u)
  const breath = (level: number) => (u: number) => level * Math.min(1, u * 5) * (1 - u) ** 1.4
  return {
    layers: [
      { hz, level: breath(0.7) },
      { hz: (u) => hz(u) * 2, level: breath(0.3) },
      { hz: (u) => hz(u) * 3, level: breath(0.16) },
      { hz: (u) => hz(u) * 5, level: breath(0.05) },
    ],
    ms,
    at,
    gain,
  }
}

export const replySounds = {
  typing: createSound({
    hits: [pat(392, 0, 0.5), pat(440, 130, 0.6), pat(415, 215, 0.5)],
    loudness: 0.03,
    room: 0.02,
  }),
  here: createSound({
    hits: [hum(57, -0.6, 95, 0, 0.6), hum(61, 1.4, 190, 125, 0.8)],
    loudness: 0.06,
    room: 0.05,
  }),
}

export function startTyping(bubble: HTMLElement) {
  bubble.removeAttribute("data-replied")
  bubble.setAttribute("data-typing", "")
  bubble.setAttribute("role", "img")
  bubble.setAttribute("aria-label", "Typing")
  bubble.replaceChildren(...Array.from({ length: 3 }, () => document.createElement("i")))
}

export function reply(bubble: HTMLElement, text: string) {
  const before = bubble.getBoundingClientRect()
  const line = document.createElement("span")
  line.textContent = text
  const others = [...bubble.parentElement!.children].filter((el) => el !== bubble)
  flip(
    others.map((el, i) => ({ el: el as HTMLElement, key: String(i) })),
    () => {
      for (const name of ["data-typing", "role", "aria-label"]) bubble.removeAttribute(name)
      bubble.replaceChildren(line)
      const after = bubble.getBoundingClientRect()
      bubble.style.setProperty("--reply-top", Math.max(0, after.height - before.height) + "px")
      bubble.style.setProperty("--reply-right", Math.max(0, after.width - before.width) + "px")
      bubble.setAttribute("data-replied", "")
      return true
    },
  )
}
