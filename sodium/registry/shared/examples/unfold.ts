import { unfold, unfoldSounds } from "@/lib/sodium-unfold"

export function attachQuestions(list: HTMLElement) {
  for (const button of list.querySelectorAll<HTMLButtonElement>("button[aria-controls]")) {
    const panel = button.nextElementSibling as HTMLElement
    panel.dataset.motion = "unfold"
    panel.hidden = !panel.toggleAttribute("data-open", button.getAttribute("aria-expanded") === "true")
  }
  const toggle = (event: Event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>("button[aria-controls]")
    if (!button) return
    const open = button.getAttribute("aria-expanded") !== "true"
    button.setAttribute("aria-expanded", String(open))
    unfoldSounds[open ? "open" : "close"]()
    void unfold(button.nextElementSibling as HTMLElement, open)
  }
  list.addEventListener("click", toggle)
  return () => list.removeEventListener("click", toggle)
}
