import { growSounds } from "@/lib/sodium-grow"

export function attachPanel(trigger: HTMLButtonElement, panel: HTMLElement) {
  panel.dataset.motion = "grow"
  const setOpen = (open: boolean) => {
    if (panel.hasAttribute("data-open") === open) return
    panel.toggleAttribute("data-open", open)
    trigger.setAttribute("aria-expanded", String(open))
    growSounds[open ? "open" : "close"]()
  }
  const events = new AbortController()
  const { signal } = events
  trigger.setAttribute("aria-expanded", "false")
  trigger.addEventListener("click", () => setOpen(!panel.hasAttribute("data-open")), { signal })
  panel.addEventListener(
    "click",
    (event) => {
      if (!(event.target as Element).closest("button")) return
      setOpen(false)
      trigger.focus()
    },
    { signal },
  )
  for (const el of [trigger, panel])
    el.addEventListener(
      "keydown",
      (event) => {
        if (event.key !== "Escape") return
        setOpen(false)
        trigger.focus()
      },
      { signal },
    )
  return () => events.abort()
}
