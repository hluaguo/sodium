import { move, moveSounds } from "@/lib/sodium-move"

export function attachPriorities(list: HTMLElement) {
  const raise = (event: Event) => {
    const button = (event.target as Element).closest("button")
    const row = button?.closest("li")
    if (!row || row === list.firstElementChild) return
    moveSounds.move()
    move(list, () => list.prepend(row))
    button!.focus()
  }
  list.addEventListener("click", raise)
  return () => list.removeEventListener("click", raise)
}
