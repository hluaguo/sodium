import { followPull, pull, pullSounds } from "@/lib/sodium-pull"

export function attachSheet(trigger: HTMLButtonElement, sheet: HTMLElement, handle: HTMLButtonElement) {
  sheet.dataset.motion = "pull"
  const setOpen = (open: boolean) => {
    if (sheet.hasAttribute("data-open") === open) return
    pull(sheet, open)
    trigger.setAttribute("aria-expanded", String(open))
    pullSounds[open ? "open" : "close"]()
    ;(open ? handle : trigger).focus({ preventScroll: true })
  }
  const open = () => setOpen(true)
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") setOpen(false)
  }
  const release = followPull(sheet, handle, () => setOpen(false))
  trigger.setAttribute("aria-expanded", "false")
  trigger.addEventListener("click", open)
  sheet.addEventListener("keydown", onKeyDown)
  return () => {
    release()
    trigger.removeEventListener("click", open)
    sheet.removeEventListener("keydown", onKeyDown)
  }
}
