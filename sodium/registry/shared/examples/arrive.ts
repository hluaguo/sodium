import { arrive, arriveSounds } from "@/lib/sodium-arrive"

export function attachInbox(list: HTMLElement, check: HTMLButtonElement, next: () => string) {
  const receive = () => {
    const row = document.createElement("li")
    row.dataset.motion = "arrive"
    row.textContent = next()
    arriveSounds.here()
    arrive(row, list, () => list.prepend(row))
  }
  check.addEventListener("click", receive)
  return () => check.removeEventListener("click", receive)
}
