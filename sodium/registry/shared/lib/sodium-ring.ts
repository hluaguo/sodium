import { createSound, type Hit, type Layer } from "./sodium-sound"

const strike: Layer[] = [
  { hz: 1865, level: 0.44, decay: 3.6, attack: 0.4 },
  { hz: 1865 * 1.503, level: 0.26, span: 0.8, decay: 4.6, attack: 0.4 },
  { hz: 1865 * 2.41, level: 0.18, span: 0.5, decay: 5 },
  { hz: 932, level: 0.3, decay: 4 },
  { noise: [2200, 9000], level: 0.3, span: 0.05 },
]
const trill = Array.from({ length: 9 }, (_, i): Hit => {
  const last = i === 8
  return { layers: strike, ms: last ? 460 : 90, at: i * 46, gain: last ? 0.62 : 0.4 + 0.03 * i }
})

export const ringSounds = {
  ring: createSound({ hits: trill, loudness: 0.06, room: 0.14 }),
}

export function createRing(root: HTMLElement, ms: number, onEnd: () => void) {
  const circle = root.querySelector("circle")!
  let drain: Animation | undefined
  return {
    start() {
      root.removeAttribute("data-rung")
      drain?.cancel()
      const steps = matchMedia("(prefers-reduced-motion: reduce)").matches ? `steps(${Math.ceil(ms / 1000)})` : "linear"
      drain = circle.animate([{ strokeDashoffset: 0 }, { strokeDashoffset: 1 }], {
        duration: ms,
        easing: steps,
        fill: "forwards",
      })
      drain.onfinish = () => {
        root.setAttribute("data-rung", "")
        onEnd()
      }
    },
    pause: () => drain?.pause(),
    resume: () => drain?.play(),
    stop: () => drain?.cancel(),
  }
}
