import { createSound, type Hit, type Layer } from "./sodium-sound"

const knock = (hz: number): Layer[] => [
  { hz: (u) => hz * (1 + 0.5 * Math.exp(-14 * u)), level: 0.8, decay: 5 },
  { hz: hz * 2.76, level: 0.42, span: 0.5 },
  { hz: hz * 5.1, level: 0.2, span: 0.24 },
  { noise: [220, 2300], level: 0.75, span: 0.2 },
]
const bounce = (hz: number, ms: number, at: number, gain: number): Hit => ({ layers: knock(hz), ms, at, gain })

export const dropSounds = {
  lift: createSound({
    hits: [
      {
        layers: [
          { hz: (u) => 240 + 210 * u, level: 0.6, decay: 3.4 },
          { noise: [500, 2400], level: 0.26, span: 0.3 },
        ],
        ms: 62,
      },
    ],
    loudness: 0.04,
    room: 0.02,
  }),
  land: createSound({
    hits: [bounce(98, 150, 0, 0.9), bounce(136, 70, 98, 0.34), bounce(158, 45, 152, 0.18)],
    loudness: 0.11,
    room: 0.05,
  }),
}

const middle = (el: HTMLElement) => {
  const { x, y, width, height } = el.getBoundingClientRect()
  return { x: x + width / 2, y: y + height / 2 }
}

function settle(item: HTMLElement, place = () => {}) {
  const before = middle(item)
  item.setAttribute("data-settling", "")
  item.removeAttribute("data-carried")
  item.removeAttribute("data-dropped")
  item.style.removeProperty("--drop-x")
  item.style.removeProperty("--drop-y")
  place()
  const after = middle(item)
  item.removeAttribute("data-settling")
  return { x: before.x - after.x, y: before.y - after.y }
}

export function carry(item: HTMLElement, target: () => HTMLElement, onDrop: () => void) {
  const events = new AbortController()
  const { signal } = events
  let start: { x: number; y: number; dx: number; dy: number } | undefined
  let over: HTMLElement | undefined
  let carried = false
  const point = (next?: HTMLElement) => {
    over?.removeAttribute("data-over")
    next?.setAttribute("data-over", "")
    over = next
  }
  const follow = (event: PointerEvent) => {
    if (!start) return
    const x = event.clientX - start.x
    const y = event.clientY - start.y
    if (!carried) {
      if (Math.hypot(x, y) < 4) return
      carried = true
      item.setAttribute("data-carried", "")
      dropSounds.lift()
    }
    item.style.setProperty("--drop-x", start.dx + x + "px")
    item.style.setProperty("--drop-y", start.dy + y + "px")
    const { left, right, top, bottom } = target().getBoundingClientRect()
    const inside = event.clientX > left && event.clientX < right && event.clientY > top && event.clientY < bottom
    point(inside ? target() : undefined)
  }
  const release = (event: PointerEvent) => {
    if (!start) return
    start = undefined
    const landing = over && event.type === "pointerup"
    point()
    if (landing) return onDrop()
    item.removeAttribute("data-carried")
    item.style.removeProperty("--drop-x")
    item.style.removeProperty("--drop-y")
  }
  item.addEventListener(
    "pointerdown",
    (event) => {
      if (event.button) return
      const { x, y } = settle(item)
      item.setAttribute("data-settling", "")
      item.style.setProperty("--drop-x", x + "px")
      item.style.setProperty("--drop-y", y + "px")
      void item.offsetWidth
      item.removeAttribute("data-settling")
      start = { x: event.clientX, y: event.clientY, dx: x, dy: y }
      carried = false
      item.setPointerCapture(event.pointerId)
    },
    { signal },
  )
  item.addEventListener("pointermove", follow, { signal })
  item.addEventListener("pointerup", release, { signal })
  item.addEventListener("pointercancel", release, { signal })
  item.addEventListener("click", (event) => (carried && event.detail ? undefined : onDrop()), { signal })
  return () => events.abort()
}

export async function drop(item: HTMLElement, target: HTMLElement) {
  target.removeAttribute("data-landed")
  const { x, y } = settle(item, () => target.append(item))
  item.style.setProperty("--fall-x", x + "px")
  item.style.setProperty("--fall-y", y + "px")
  item.setAttribute("data-dropped", "")
  const fall = item.getAnimations().find((animation) => "animationName" in animation)
  const landed = await fall?.finished.then(
    () => true,
    () => false,
  )
  if (landed === false || item.parentElement !== target) return false
  target.setAttribute("data-landed", "")
  return true
}
