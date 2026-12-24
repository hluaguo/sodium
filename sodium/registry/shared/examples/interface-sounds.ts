import { attachInterfaceSounds } from "@/lib/sodium-interface-sounds"
import { setSoundEnabled } from "@/lib/sodium-sound"

export function attachSoundPreference(checkbox: HTMLInputElement) {
  const detach = attachInterfaceSounds()
  const apply = () => {
    setSoundEnabled(checkbox.checked)
    localStorage.setItem("sound", checkbox.checked ? "on" : "off")
  }
  checkbox.checked = localStorage.getItem("sound") === "on"
  setSoundEnabled(checkbox.checked)
  checkbox.addEventListener("change", apply)
  return () => {
    checkbox.removeEventListener("change", apply)
    detach()
  }
}
