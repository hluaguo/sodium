import { carry, drop, dropSounds } from "@/lib/sodium-drop"

export function attachFiling(item: HTMLElement, places: HTMLElement[], onLand: (place: HTMLElement) => void) {
  const next = () => places.find((place) => place !== item.parentElement)!
  item.dataset.motion = "drop"
  return carry(item, next, async () => {
    const place = next()
    const landed = drop(item, place)
    item.focus({ preventScroll: true })
    if (!(await landed)) return
    dropSounds.land()
    onLand(place)
  })
}
