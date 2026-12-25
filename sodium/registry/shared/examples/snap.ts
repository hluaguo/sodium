import { createSnap } from "@/lib/sodium-snap"

const sizes = ["Tiny", "Small", "Regular", "Large", "Huge"]

export function attachTextSize(track: HTMLElement, onChange: (size: string) => void) {
  const input = track.querySelector("input")!
  track.dataset.motion = "snap"
  const release = createSnap(track, input)
  const change = () => {
    const size = sizes[input.valueAsNumber]!
    input.setAttribute("aria-valuetext", size)
    onChange(size)
  }
  change()
  input.addEventListener("input", change)
  return () => {
    input.removeEventListener("input", change)
    release()
  }
}
