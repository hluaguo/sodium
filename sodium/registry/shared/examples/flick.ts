import { flickSounds } from "@/lib/sodium-flick"

export function attachSwitch(button: HTMLButtonElement, onChange: (on: boolean) => void) {
  button.dataset.motion = "flick"
  const toggle = () => {
    const on = button.getAttribute("aria-checked") !== "true"
    button.setAttribute("aria-checked", String(on))
    flickSounds[on ? "on" : "off"]()
    onChange(on)
  }
  button.addEventListener("click", toggle)
  return () => button.removeEventListener("click", toggle)
}
