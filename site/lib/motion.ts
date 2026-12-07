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
 * Moves an indicator element onto the active item of a nav, so it slides
 * between items instead of jumping. Pass `immediate = true` for static exemptions
 * such as window resize.
 */
export function slideIndicator(nav: HTMLElement, indicator: HTMLElement, selector = '[aria-current="page"]') {
  return (immediate = false) => {
    const active = nav.querySelector<HTMLElement>(selector)
    if (!active) {
      indicator.style.opacity = "0"
      return
    }
    const skip = immediate || indicator.style.opacity !== "1" || prefersReducedMotion()
    const from = skip ? undefined : indicator.getBoundingClientRect()
    // Commit the new layout immediately, then invert only the visual transform.
    // Reading the current rectangle also makes an interrupted slide continuous.
    indicator.style.transition = "none"
    indicator.style.setProperty("--x", `${active.offsetLeft}px`)
    indicator.style.setProperty("--y", `${active.offsetTop}px`)
    indicator.style.setProperty("--w", `${active.offsetWidth}px`)
    indicator.style.setProperty("--h", `${active.offsetHeight}px`)
    indicator.style.setProperty("--dx", "0px")
    indicator.style.setProperty("--dy", "0px")
    indicator.style.setProperty("--sx", "1")
    indicator.style.setProperty("--sy", "1")
    if (from && from.width > 0 && from.height > 0) {
      const to = indicator.getBoundingClientRect()
      if (to.width > 0 && to.height > 0) {
        indicator.style.setProperty("--dx", `${from.left - to.left}px`)
        indicator.style.setProperty("--dy", `${from.top - to.top}px`)
        indicator.style.setProperty("--sx", String(from.width / to.width))
        indicator.style.setProperty("--sy", String(from.height / to.height))
      }
    }
    indicator.style.opacity = "1"
    // Force the inverse state to commit before releasing the CSS transition.
    indicator.getBoundingClientRect()
    indicator.style.transition = ""
    indicator.style.setProperty("--dx", "0px")
    indicator.style.setProperty("--dy", "0px")
    indicator.style.setProperty("--sx", "1")
    indicator.style.setProperty("--sy", "1")
  }
}
