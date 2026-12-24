export const flapAlphabet = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,:-!?'/&"

export type FlapTileOptions = { onStep?: (tile: HTMLElement) => void; onSettle?: () => void }

export function createFlapTile(parent: HTMLElement, initial: string, { onStep, onSettle }: FlapTileOptions = {}) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)")
  const make = (host: HTMLElement, name: string, char?: string) => {
    const el = document.createElement("span")
    el.setAttribute("data-sd-flap-" + name, "")
    if (char !== undefined) el.textContent = char
    host.append(el)
    return el
  }
  const el = make(parent, "tile")
  const top = make(make(el, "top"), "glyph", initial)
  const bottom = make(make(el, "bottom"), "glyph", initial)
  const flap = make(el, "flap")
  const front = make(make(flap, "front"), "glyph", initial)
  const back = make(make(flap, "back"), "glyph", initial)
  let current = initial
  let target = initial
  let next: string | undefined
  let steps = 0

  const advance = (delay = 0) => {
    const from = flapAlphabet.indexOf(current)
    const distance = (flapAlphabet.indexOf(target) - from + flapAlphabet.length) % flapAlphabet.length
    const stride = Math.max(1, Math.ceil(distance / Math.max(1, 5 - steps)))
    next = reduced.matches ? target : flapAlphabet[(from + stride) % flapAlphabet.length]!
    top.textContent = back.textContent = next
    front.textContent = current
    bottom.textContent = reduced.matches ? next : current
    steps++
    el.style.setProperty("--_flap-delay", `${reduced.matches ? 0 : delay}ms`)
    el.toggleAttribute("data-alternate")
    el.toggleAttribute("data-landing", next === target)
    el.setAttribute("data-flipping", "")
  }
  flap.addEventListener("animationend", (event) => {
    if (event.target !== flap || event.pseudoElement || next === undefined) return
    current = next
    next = undefined
    bottom.textContent = current
    if (current !== target) return advance()
    el.removeAttribute("data-flipping")
    onSettle?.()
  })
  flap.addEventListener("animationstart", (event) => {
    if (event.target === flap && !event.pseudoElement && !reduced.matches) onStep?.(el)
  })

  return {
    settledAt: (char: string) => next === undefined && current === char,
    to(char: string, delay = 0) {
      target = char
      steps = 0
      if (next === undefined && current !== target) advance(delay)
    },
    stop() {
      next = undefined
    },
  }
}
