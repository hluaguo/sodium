import { confirmSounds } from "./sodium-confirm"
import { flapSound } from "./sodium-flap"
import { flickSounds } from "./sodium-flick"
import { glideSounds } from "./sodium-glide"
import { growSounds } from "./sodium-grow"
import { holdSounds } from "./sodium-hold"
import { soundEnabled } from "./sodium-sound"

const attributes = ["aria-checked", "aria-pressed", "aria-selected", "aria-expanded", "data-state"]

function chooseSound(el: HTMLElement) {
  const role = el.getAttribute("role")
  const peers = [...(el.closest('[role="tablist"], [role="radiogroup"]')?.querySelectorAll(`[role="${role}"]`) ?? [])]
  glideSounds.select(Math.max(0, peers.indexOf(el)), peers.length)
}

export function attachInterfaceSounds(root: Document | HTMLElement = document) {
  let stopHold = () => {}
  const observer = new MutationObserver((records) => {
    if (!soundEnabled()) return
    const heard = new Map<string, () => unknown>()
    for (const { target, attributeName, oldValue } of records) {
      const el = target as HTMLElement
      const value = el.getAttribute(attributeName!)
      if (value === oldValue) continue
      const role = el.getAttribute("role")
      if (attributeName === "data-state") {
        if (el.dataset.slot === "hold-to-confirm") {
          stopHold()
          stopHold = value === "holding" ? holdSounds.holding() : () => {}
          if (value === "confirmed") heard.set("hold", holdSounds.done)
        } else if (value === "copied") heard.set("confirm", confirmSounds.done)
      } else if (attributeName === "aria-expanded") {
        if (!el.matches("button")) continue
        if (value === "true") heard.set("grow", growSounds.open)
        else if (!heard.has("grow")) heard.set("grow", growSounds.close)
      } else if (role === "tab" || role === "radio") {
        if (value === "true") heard.set("glide", () => chooseSound(el))
      } else if (attributeName !== "aria-selected") {
        heard.set("flick", value === "true" ? flickSounds.on : flickSounds.off)
      }
    }
    for (const play of heard.values()) play()
  })
  const onFlap = (event: Event) => {
    const { target, animationName } = event as AnimationEvent
    if (!animationName.startsWith("sd-flap-turn")) return
    const tile = (target as Element).closest<HTMLElement>("[data-sd-flap-tile]")
    if (tile && !tile.closest("[data-sd-flap-board]")) flapSound(tile)
  }
  observer.observe(root, { subtree: true, attributeFilter: attributes, attributeOldValue: true })
  root.addEventListener("animationstart", onFlap)
  return () => {
    observer.disconnect()
    root.removeEventListener("animationstart", onFlap)
    stopHold()
  }
}
