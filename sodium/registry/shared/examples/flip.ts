import { flipKeyed } from "@/lib/sodium-flip"

export function moveToTop(list: HTMLElement, row: HTMLElement) {
  return flipKeyed(list, "[data-id]", "data-id", () => {
    if (list.firstElementChild === row) return false
    list.prepend(row)
    return true
  })
}
