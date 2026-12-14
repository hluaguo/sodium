import { readClock } from "./sodium-clock"
import { afterCommit } from "./sodium-flip"

export type WorldClockCity = {
  value: string
  label: string
  latitude: number
  longitude: number
  keywords?: readonly string[]
}

export type WorldClockProps = {
  cities: readonly WorldClockCity[]
  value?: string
  defaultValue?: string
  onValueChange?: (zone: string) => void
  label?: string
  locale?: string
}

export function clockFace(cities: readonly WorldClockCity[], value: string | undefined, now: Date, locale = "en-GB") {
  if (!cities.length) return
  const index = Math.max(
    0,
    cities.findIndex((city) => city.value === value),
  )
  const at = (step: number) => cities[(index + step + cities.length) % cities.length]
  const city = cities[index]
  const read = (city: WorldClockCity) =>
    readClock({ locale, timeZone: city.value, hour12: false, twoDigitHour: true }, now)
  const current = read(city)
  const neighbor = (step: number) => {
    const place = at(step)
    const { datetime, time } = read(place)
    const day =
      datetime.slice(0, 10) === current.datetime.slice(0, 10)
        ? ""
        : new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: place.value }).format(now) + " "
    return { ...place, datetime, time: day + time }
  }
  const count = Math.min(4, cities.length - 1)
  const date = new Intl.DateTimeFormat(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: city.value,
  }).format(now)
  const offset = "UTC" + current.datetime.slice(-6)
  return {
    city,
    at,
    date,
    offset,
    above: Array.from({ length: Math.floor(count / 2) }, (_, i) => neighbor(i - Math.floor(count / 2))),
    below: Array.from({ length: Math.ceil(count / 2) }, (_, i) => neighbor(i + 1)),
  }
}

export function selectCity(root: HTMLElement | null, zone: string, change: () => void) {
  if (!root) return change()
  const neighbor = (selector: string) => root.querySelector<HTMLElement>(selector)?.dataset.sdClockPlace
  const direction =
    neighbor('[data-sd-clock-nearby="above"] > :last-child') === zone
      ? -1
      : neighbor('[data-sd-clock-nearby="below"] > :first-child') === zone
        ? 1
        : 0
  afterCommit(root, { attributes: true, attributeFilter: ["data-city"] }, () => {
    if (root.dataset.city !== zone) return
    root.dataset.roll = String(direction)
    for (const animation of root.getAnimations({ subtree: true })) {
      if (animation instanceof CSSAnimation && animation.animationName === "sd-clock-roll") {
        animation.currentTime = 0
        animation.play()
      }
    }
  })
  change()
}

export function browseCities(root: HTMLElement, move: (step: number) => void) {
  let wheelDistance = 0
  let previous = 0
  let drag: { id: number; axis: "clientX" | "clientY"; origin: number; moved: boolean } | undefined
  const open = () => root.querySelector('[data-slot="combobox-input"][aria-expanded="true"]')
  const wheel = (e: WheelEvent) => {
    if (e.ctrlKey || e.metaKey || e.defaultPrevented || open() || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return
    if (!(e.target as Element).closest("[data-sd-clock-cities]")) return
    if (!root.querySelector("[data-sd-clock-place]")) return
    e.preventDefault()
    if (e.timeStamp - previous > 180 || e.deltaY * wheelDistance < 0) wheelDistance = 0
    previous = e.timeStamp
    wheelDistance += e.deltaMode === 0 ? e.deltaY : Math.sign(e.deltaY) * 64
    if (Math.abs(wheelDistance) < 64) return
    move(Math.sign(wheelDistance))
    wheelDistance = 0
  }
  const down = (e: PointerEvent) => {
    if (!e.isPrimary || e.button !== 0 || open() || !root.querySelector("[data-sd-clock-place]")) return
    drag = undefined
    const el = e.target as Element
    if (el.closest('[data-slot="time-zone-picker"]')) return
    const axis = el.closest('[data-slot="globe"]') ? "clientX" : "clientY"
    drag = { id: e.pointerId, axis, origin: e[axis], moved: false }
  }
  const pan = (e: PointerEvent) => {
    if (!drag || drag.id !== e.pointerId) return
    if (!e.buttons) {
      drag = undefined
      return
    }
    const delta = drag.origin - e[drag.axis]
    const stride = drag.axis === "clientY" ? 40 : 56
    if (Math.abs(delta) < stride) return
    if (!drag.moved) root.setPointerCapture(e.pointerId)
    drag.moved = true
    drag.origin -= Math.sign(delta) * stride
    move(Math.sign(delta))
  }
  const end = (e: PointerEvent) => {
    if (drag?.id !== e.pointerId) return
    if (e.type === "lostpointercapture" && e.target !== root) return
    drag = undefined
  }
  const key = (e: KeyboardEvent) => {
    if (
      e.defaultPrevented ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      open() ||
      !(e.target as Element).closest("[data-sd-clock-place]")
    )
      return
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return
    e.preventDefault()
    move(e.key === "ArrowDown" ? 1 : -1)
  }
  const controller = new AbortController()
  const { signal } = controller
  root.addEventListener("wheel", wheel, { passive: false, signal })
  root.addEventListener("pointerdown", down, { signal })
  root.addEventListener("pointermove", pan, { signal })
  root.addEventListener("pointerup", end, { signal })
  root.addEventListener("pointercancel", end, { signal })
  root.addEventListener("lostpointercapture", end, { signal })
  root.addEventListener("keydown", key, { signal })
  return () => controller.abort()
}
