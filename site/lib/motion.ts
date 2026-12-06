import { flush } from "solid-js"

/** Site-only motion helpers. Components animate with CSS alone. */

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => { finished: Promise<void> }
}

export const prefersReducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches

/**
 * Runs a DOM update inside a view transition, when the browser has them.
 * `kind` lands on <html data-vt> for the transition, so CSS can pick an animation.
 */
export function withViewTransition(update: () => void, kind = "page") {
  const doc = document as ViewTransitionDocument
  if (!doc.startViewTransition || prefersReducedMotion()) {
    update()
    return
  }
  const root = document.documentElement
  root.dataset.vt = kind
  const transition = doc.startViewTransition(() => {
    update()
    flush()
  })
  transition.finished.finally(() => {
    if (root.dataset.vt === kind) delete root.dataset.vt
  })
}

/**
 * A light that follows the pointer across anything marked `data-spot`:
 * sets --mx and --my on it, and CSS draws the glow.
 */
export function installSpotlight() {
  let frame = 0
  let last: PointerEvent | null = null
  document.addEventListener(
    "pointermove",
    (event) => {
      last = event
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        const target = (last?.target as Element | null)?.closest?.<HTMLElement>("[data-spot]")
        if (!target || !last) return
        const rect = target.getBoundingClientRect()
        target.style.setProperty("--mx", `${last.clientX - rect.left}px`)
        target.style.setProperty("--my", `${last.clientY - rect.top}px`)
      })
    },
    { passive: true },
  )
}

/**
 * Moves an indicator element onto the active item of a nav, so it slides
 * between items instead of jumping. Returns a function to call after the active item changes.
 */
export function slideIndicator(nav: HTMLElement, indicator: HTMLElement, selector = '[aria-current="page"]') {
  return () => {
    const active = nav.querySelector<HTMLElement>(selector)
    if (!active) {
      indicator.style.opacity = "0"
      return
    }
    const first = indicator.style.opacity !== "1"
    if (first) indicator.style.transition = "none"
    indicator.style.setProperty("--x", `${active.offsetLeft}px`)
    indicator.style.setProperty("--y", `${active.offsetTop}px`)
    indicator.style.setProperty("--w", `${active.offsetWidth}px`)
    indicator.style.setProperty("--h", `${active.offsetHeight}px`)
    indicator.style.opacity = "1"
    if (first) {
      indicator.getBoundingClientRect()
      indicator.style.transition = ""
    }
  }
}
