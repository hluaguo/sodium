import { click, createSound, setSoundEnabled } from "@/lib/sodium-sound"

export const knock = createSound({
  hits: [
    { layers: click(420, 0.9), ms: 90 },
    { layers: click(380, 0.8), ms: 110, at: 140 },
  ],
  loudness: 0.1,
  room: 0.12,
})

export function attachKnock(button: HTMLButtonElement) {
  const play = () => {
    setSoundEnabled(true)
    knock()
  }
  button.addEventListener("click", play)
  return () => button.removeEventListener("click", play)
}
