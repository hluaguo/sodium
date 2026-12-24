import { click, createSound, shift } from "./sodium-sound"

const swell = (level: number) => (u: number) => 4 * level * u * (1 - u)
const climb = (u: number) => 97 + 406 * u * u
const rising = (level: number) => (u: number) => level * u * u * Math.min(1, (1 - u) * 9)

export const holdSounds = {
  holding: createSound({
    hits: [
      {
        layers: shift(
          [
            { noise: [93, 783], level: swell(0.34), span: 0.911, at: 0.052 },
            { noise: [661, 3499], level: swell(0.41), span: 0.74, at: 0.25 },
            { hz: climb, level: rising(0.42) },
            { hz: (u) => climb(u) * 2.01, level: rising(0.092) },
          ],
          -3,
        ),
        ms: 900,
      },
    ],
    loudness: 0.06,
    room: 0.05,
  }),
  done: createSound({
    hits: [
      {
        layers: shift(
          [
            ...click(587, 0.62),
            { noise: [312, 1192], level: swell(0.18), span: 0.41, at: 0.01 },
            ...click(217, 1.12, 0.291),
            { hz: 131, level: 0.39, span: 0.69, at: 0.276 },
            { hz: 1268, level: 0.12, span: 0.53, at: 0.346 },
          ],
          -2,
        ),
        ms: 200,
      },
    ],
    loudness: 0.12,
    room: 0.06,
  }),
}

export function followHold(button: HTMLElement) {
  let stop = () => {}
  const observer = new MutationObserver(() => {
    const state = button.dataset.state
    stop()
    stop = state === "holding" ? holdSounds.holding() : () => {}
    if (state === "confirmed") holdSounds.done()
  })
  observer.observe(button, { attributeFilter: ["data-state"] })
  return () => {
    observer.disconnect()
    stop()
  }
}
