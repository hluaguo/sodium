import { createFlapTile, flapAlphabet } from "./sodium-flap-tile"
import { createSound, shift } from "./sodium-sound"

export const flapSounds = {
  land: createSound({
    hits: [
      {
        layers: shift(
          [
            { hz: 1270, level: 0.38, span: 0.63 },
            { hz: 2860, level: 0.21, span: 0.59, at: 0.01 },
            { hz: 450, level: 0.27, span: 0.94, at: 0.033 },
            { noise: [1070, 7413], level: 0.63, span: 0.14 },
          ],
          -7,
        ),
        ms: 50,
      },
    ],
    loudness: 0.05,
    room: 0.03,
  }),
}

const IMPACT = 0.62

export function flapSound(tile: HTMLElement) {
  const { left, width } = tile.getBoundingClientRect()
  const turn = Number.parseFloat(getComputedStyle(tile.querySelector("[data-sd-flap-flap]")!).animationDuration) * 1000
  flapSounds.land({
    delay: tile.hasAttribute("data-landing") ? turn * IMPACT : turn,
    pan: ((left + width / 2) / innerWidth - 0.5) * 1.2,
    semitones: Math.random() * 3.5 - 1.8,
    gain: 0.55 + Math.random() * 0.45,
  })
}

type FlapBoardOptions = { columns?: number; stagger?: number }

export function createFlapBoard(board: HTMLElement, text: string, options: FlapBoardOptions = {}) {
  const { columns = text.length, stagger = 34 } = options
  const letters = (message: string) =>
    Array.from({ length: columns }, (_, i) => {
      const letter = message[i]?.toUpperCase() ?? " "
      return flapAlphabet.includes(letter) ? letter : " "
    })
  const row = document.createElement("div")
  row.setAttribute("data-sd-flap-row", "")
  board.setAttribute("data-sd-flap-board", "")
  board.setAttribute("role", "img")
  board.setAttribute("aria-label", text)
  board.style.setProperty("--_columns", String(columns))
  board.replaceChildren(row)
  const tiles = letters(text).map((letter) => createFlapTile(row, letter, { onStep: flapSound }))
  return {
    show(message: string) {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) flapSounds.land()
      board.setAttribute("aria-label", message)
      letters(message).forEach((letter, i) => tiles[i]!.to(letter, i * stagger))
    },
    stop: () => tiles.forEach((tile) => tile.stop()),
  }
}
