import { createSound, shift, tick, type Hit } from "./sodium-sound"

const TICKS = 11
const roll = (direction: number): Hit[] =>
  Array.from({ length: TICKS }, (_, i) => {
    const last = i === TICKS - 1
    return {
      layers: shift(tick, direction * (i * 0.55 - 3) - (last ? 9 : 4)),
      ms: last ? 74 : 20,
      at: 700 * (1 - (1 - i / TICKS) ** 0.42),
      gain: last ? 0.8 : 0.3 + i * 0.02,
    }
  })

export const tallySounds = {
  up: createSound({ hits: roll(1), loudness: 0.055, room: 0.04 }),
  down: createSound({ hits: roll(-1), loudness: 0.045, room: 0.04 }),
}

const cells = Array.from({ length: 20 }, (_, i) => i % 10).join("\n")

export function createTally(root: HTMLElement, value: number, format = (n: number) => n.toLocaleString("en-US")) {
  const show = (next: number) => {
    const text = format(next)
    const up = next >= value
    const characters = Array.from(text).toReversed()
    const count = Number(text.replace(/\D/g, ""))
    const before = Number(format(value).replace(/\D/g, ""))
    const moves: (() => void)[] = []
    let place = 0
    while (root.childElementCount > characters.length) root.firstElementChild!.remove()
    characters.forEach((character, i) => {
      const digit = /\d/.test(character)
      let cell = root.children[root.childElementCount - 1 - i] as HTMLElement | undefined
      if (!cell || cell.hasAttribute("data-sd-tally-wheel") !== digit) {
        const fresh = document.createElement("span")
        fresh.toggleAttribute("data-sd-tally-wheel", digit)
        if (digit) fresh.append(Object.assign(document.createElement("span"), { textContent: cells }))
        if (cell) cell.replaceWith(fresh)
        else root.prepend(fresh)
        cell = fresh
      }
      if (!digit) return void (cell.textContent = character)
      const strip = cell.firstElementChild as HTMLElement
      const height = cell.getBoundingClientRect().height
      const seen = height ? (cell.getBoundingClientRect().top - strip.getBoundingClientRect().top) / height : 0
      const target = Number(character)
      cell.style.setProperty("--tally-place", String(place))
      const turns = Math.abs(Math.floor(count / 10 ** place) - Math.floor(before / 10 ** place))
      place++
      let start = seen % 10
      let end = target
      if (up) {
        if (end < start - 1) end += 10
        if (turns >= 10 && end < 10) end += 10
      } else {
        start += 10
        end += 10
        if (end > start + 1) end -= 10
        if (turns >= 10 && end >= 10) end -= 10
      }
      strip.style.transition = "none"
      strip.style.translate = `0 ${start * -5}%`
      moves.push(() => {
        strip.style.transition = ""
        strip.style.translate = `0 ${end * -5}%`
      })
    })
    void root.offsetWidth
    for (const move of moves) move()
    root.setAttribute("aria-label", text)
    value = next
  }
  root.setAttribute("role", "img")
  root.replaceChildren()
  show(value)
  return show
}
