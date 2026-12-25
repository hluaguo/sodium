import { createSound, type Layer } from "./sodium-sound"

const swell = (level: number) => (u: number) => 4 * level * u * (1 - u)
const runner = (at: number): Layer[] => [
  { noise: [140, 760], level: swell(0.5), span: 0.78, at },
  { noise: [900, 2900], level: swell(0.2), span: 0.6, at: at + 0.06 },
]
const stop = (at: number, level: number): Layer[] => [
  { hz: (u) => 74 + 58 * Math.exp(-9 * u), level, span: 0.3, at, decay: 4.6 },
  { hz: 231, level: level * 0.4, span: 0.16, at },
  { noise: [130, 1100], level: level * 0.8, span: 0.12, at },
]

export const pullSounds = {
  open: createSound({ hits: [{ layers: [...runner(0), ...stop(0.7, 0.9)], ms: 310 }], loudness: 0.075, room: 0.04 }),
  close: createSound({ hits: [{ layers: [...stop(0, 0.5), ...runner(0.12)], ms: 230 }], loudness: 0.05, room: 0.03 }),
}

export function pull(sheet: HTMLElement, open: boolean) {
  if (open) sheet.style.removeProperty("--pull")
  sheet.toggleAttribute("data-open", open)
}

export function followPull(sheet: HTMLElement, handle: HTMLElement, close: () => void) {
  const events = new AbortController()
  const { signal } = events
  let start: number | undefined
  let last = { y: 0, time: 0 }
  let distance = 0
  let speed = 0
  let dragged = false
  const release = (event: PointerEvent) => {
    if (start === undefined) return
    start = undefined
    sheet.removeAttribute("data-pulling")
    const flicked = event.timeStamp - last.time < 80 && speed > 0.4
    if (dragged && event.type === "pointerup" && (flicked || distance > sheet.offsetHeight * 0.4)) close()
    else sheet.style.removeProperty("--pull")
  }
  handle.addEventListener(
    "pointerdown",
    (event) => {
      if (event.button) return
      const rest = sheet.offsetParent!.getBoundingClientRect().top + sheet.offsetTop
      distance = sheet.getBoundingClientRect().top - rest
      start = event.clientY - distance
      last = { y: event.clientY, time: event.timeStamp }
      speed = 0
      dragged = false
      handle.setPointerCapture(event.pointerId)
      sheet.style.setProperty("--pull", distance + "px")
      sheet.setAttribute("data-pulling", "")
    },
    { signal },
  )
  handle.addEventListener(
    "pointermove",
    (event) => {
      if (start === undefined) return
      speed = (event.clientY - last.y) / Math.max(1, event.timeStamp - last.time)
      last = { y: event.clientY, time: event.timeStamp }
      const next = Math.max(0, event.clientY - start)
      dragged ||= Math.abs(next - distance) > 3
      if (!dragged) return
      distance = next
      sheet.style.setProperty("--pull", distance + "px")
    },
    { signal },
  )
  handle.addEventListener("pointerup", release, { signal })
  handle.addEventListener("pointercancel", release, { signal })
  handle.addEventListener("click", (event) => (dragged && event.detail ? undefined : close()), { signal })
  return () => events.abort()
}
