import { createFlapBoard } from "@/lib/sodium-flap"

const messages = ["GATE 12 OPEN", "BUILD PASSED", "LUNCH AT ONE", "SHIP IT  MAX"]

export function attachBoard(board: HTMLElement, next: HTMLButtonElement) {
  let index = 0
  const flaps = createFlapBoard(board, messages[0]!)
  const advance = () => flaps.show(messages[++index % messages.length]!)
  next.addEventListener("click", advance)
  return () => {
    next.removeEventListener("click", advance)
    flaps.stop()
  }
}
