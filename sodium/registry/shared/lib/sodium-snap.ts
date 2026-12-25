import { click, createSound, shift, type Layer } from "./sodium-sound"

const detent: Layer[] = [
  { hz: 1640, level: 0.34, span: 0.42, decay: 7, attack: 0.2 },
  { hz: 588, level: 0.58, decay: 7 },
  { noise: [1300, 6200], level: 0.5, span: 0.16 },
]
const pass = createSound({ hits: [{ layers: detent, ms: 34 }], loudness: 0.05, room: 0.02 })

export const snapSounds = {
  pass: (step: number, steps: number) => pass({ semitones: (step / steps) * 7 - 3, pan: (step / steps - 0.5) * 0.6 }),
  land: createSound({
    hits: [{ layers: [...shift(click(296, 1), -5), ...click(412, 0.5, 0.34)], ms: 78 }],
    loudness: 0.09,
    room: 0.04,
  }),
  detent: pass,
}

const magnet = (position: number) => {
  const step = Math.round(position)
  return step + 4 * (position - step) ** 3
}

export function createSnap(track: HTMLElement, input: HTMLInputElement) {
  const rail = track.lastElementChild as HTMLElement
  const steps = Number(input.max) - Number(input.min)
  const events = new AbortController()
  const { signal } = events
  let held: number | undefined
  const place = (position: number) => track.style.setProperty("--snap", String(position / steps))
  const step = () => input.valueAsNumber - Number(input.min)
  const follow = (event: PointerEvent) => {
    if (held === undefined || held !== event.pointerId) return
    const { left, width } = track.getBoundingClientRect()
    const travel = (rail.offsetWidth / track.offsetWidth) * width
    const position = ((event.clientX - left - (width - travel) / 2) / travel) * steps
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches
    track.setAttribute("data-snapping", "")
    place(still ? step() : magnet(Math.max(0, Math.min(steps, position))))
  }
  const release = (event: PointerEvent) => {
    if (held === undefined || held !== event.pointerId) return
    held = undefined
    place(step())
    const landed = event.type === "pointerup" && track.hasAttribute("data-snapping")
    track.removeAttribute("data-snapping")
    if (landed) snapSounds.land()
  }
  place(step())
  input.addEventListener("pointerdown", (event) => (held ??= event.pointerId), { signal })
  input.addEventListener("pointermove", follow, { signal })
  input.addEventListener("pointerup", release, { signal })
  input.addEventListener("pointercancel", release, { signal })
  input.addEventListener(
    "input",
    () => {
      snapSounds.pass(step(), steps)
      if (!track.hasAttribute("data-snapping")) place(step())
    },
    { signal },
  )
  return () => events.abort()
}
