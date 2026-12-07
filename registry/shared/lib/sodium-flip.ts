/**
 * FLIP for keyed lists, framework-free. Call flip(rows, mutate) around a
 * reorder: measure the current *visual* positions, commit layout, then let
 * the compositor settle the inverse translation. Repeated input interrupts
 * an in-flight animation from its actual current frame.
 */
const running = new WeakMap<HTMLElement, Animation>()
const pending = new WeakMap<HTMLElement, () => void>()

function durationMs(value: string) {
  const token = value.trim()
  const valueNumber = Number.parseFloat(token)
  return Number.isFinite(valueNumber) ? valueNumber * (token.endsWith("ms") ? 1 : token.endsWith("s") ? 1000 : 1) : 300
}

export function flip(rows: { el: HTMLElement; key: string }[], mutate: () => boolean) {
  const parent = rows[0]?.el.parentElement
  const win = parent?.ownerDocument.defaultView
  if (!parent || !win) return mutate()
  const reduced = () => win.matchMedia("(prefers-reduced-motion: reduce)").matches
  if (reduced()) {
    pending.get(parent)?.()
    for (const { el } of rows) running.get(el)?.cancel()
    return mutate()
  }

  // Cancel an uncommitted observation from a previous reorder. Do not cancel
  // active transitions until their current visual positions have been measured.
  pending.get(parent)?.()
  const active = parent.ownerDocument.activeElement as HTMLElement | null
  const first = new Map(rows.map(({ el }) => [el, el.getBoundingClientRect()]))
  let done = false
  let timer: ReturnType<typeof setTimeout> | undefined
  const cleanup = () => {
    done = true
    observer.disconnect()
    if (timer !== undefined) clearTimeout(timer)
    if (pending.get(parent) === cleanup) pending.delete(parent)
  }
  const play = () => {
    if (done) return
    cleanup()
    for (const child of parent.children) {
      const el = child as HTMLElement
      const before = first.get(el)
      if (!before) continue
      running.get(el)?.cancel()
      if (reduced()) continue
      const after = el.getBoundingClientRect()
      const x = before.left - after.left
      const y = before.top - after.top
      if (Math.abs(x) < 1 && Math.abs(y) < 1) continue
      const style = win.getComputedStyle(el)
      const duration = durationMs(style.getPropertyValue("--sd-duration-slow"))
      const spring = style.getPropertyValue("--sd-spring-soft").trim()
      const easing = spring && CSS.supports("animation-timing-function", spring) ? spring : style.getPropertyValue("--sd-ease").trim() || "ease-out"
      const animation = el.animate([{ translate: `${x}px ${y}px` }, { translate: "0 0" }], { duration, easing })
      running.set(el, animation)
      const clear = () => { if (running.get(el) === animation) running.delete(el) }
      void animation.finished.then(clear, clear)
    }
    if (active?.isConnected && parent.ownerDocument.activeElement !== active) active.focus({ preventScroll: true })
  }
  const observer = new MutationObserver(play)
  observer.observe(parent, { childList: true })
  pending.set(parent, cleanup)
  timer = setTimeout(play, 120)
  const changed = mutate()
  if (!changed) cleanup()
  return changed
}
