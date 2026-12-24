import { createFlapTile, flapAlphabet } from "@/lib/sodium-flap-tile"

export function attachLetter(row: HTMLElement, next: HTMLButtonElement) {
  let index = 1
  const tile = createFlapTile(row, "A")
  const advance = () => tile.to(flapAlphabet[++index % flapAlphabet.length]!)
  next.addEventListener("click", advance)
  return () => {
    next.removeEventListener("click", advance)
    tile.stop()
  }
}
