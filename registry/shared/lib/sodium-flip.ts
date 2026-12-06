/**
 * FLIP for keyed lists, framework-free. Call `flip(rows, mutate)` around a
 * reorder: it measures each row, lets the framework commit the new order,
 * then plays each row from its old position to its new one on the compositor.
 * Focus stays on the control that started the move.
 */
export function flip(rows: { el: HTMLElement; key: string }[], mutate: () => boolean) {
  const parent = rows[0]?.el.parentElement
  if (typeof window === "undefined" || !parent || matchMedia("(prefers-reduced-motion: reduce)").matches) return mutate()
  const active = document.activeElement as HTMLElement | null
  const first = new Map(rows.map((row) => [row.el, row.el.getBoundingClientRect().top]))
  let done = false
  const play = () => {
    if (done) return
    done = true
    observer.disconnect()
    clearTimeout(timer)
    for (const el of parent.children) {
      const before = first.get(el as HTMLElement)
      if (before === undefined) continue
      const dy = before - el.getBoundingClientRect().top
      if (Math.abs(dy) < 1) continue
      const duration = parseFloat(getComputedStyle(el).getPropertyValue("--sd-duration-slow")) || 300
      ;(el as HTMLElement).animate([{ translate: `0 ${dy}px` }, { translate: "0 0" }], { duration, easing: "cubic-bezier(0.32, 0.72, 0, 1)" })
    }
    if (active?.isConnected && document.activeElement !== active) active.focus({ preventScroll: true })
  }
  const observer = new MutationObserver(play)
  observer.observe(parent, { childList: true })
  const timer = setTimeout(play, 120)
  const changed = mutate()
  if (!changed) { done = true; observer.disconnect(); clearTimeout(timer) }
  return changed
}
