import { onSettled } from "solid-js"
import { prefersReducedMotion } from "./motion"

export interface Linearizer {
  next(): number
  current(): number
  isCurrent(token: number): boolean
}

/** Only the latest intent may commit an asynchronous result. */
export function createLinearizer(): Linearizer {
  let seq = 0
  return {
    next: () => ++seq,
    current: () => seq,
    isCurrent: (token) => token === seq,
  }
}

export function hitstop(ms = 45, signal?: AbortSignal): Promise<void> {
  if (prefersReducedMotion()) return Promise.resolve()
  const aborted = () => new DOMException("Aborted", "AbortError")
  if (signal?.aborted) return Promise.reject(aborted())
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort)
      resolve()
    }, ms)
    function onAbort() {
      clearTimeout(timer)
      signal?.removeEventListener("abort", onAbort)
      reject(aborted())
    }
    signal?.addEventListener("abort", onAbort, { once: true })
  })
}

const impactTimers = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>()

export function triggerImpact(el: HTMLElement | null | undefined, durationMs = 220): void {
  if (!el || prefersReducedMotion()) return
  clearTimeout(impactTimers.get(el))
  delete el.dataset.impact
  void el.offsetWidth
  el.dataset.impact = "true"
  impactTimers.set(
    el,
    setTimeout(() => {
      delete el.dataset.impact
      impactTimers.delete(el)
    }, durationMs),
  )
}

/** Open immediately on intent, then give the pointer a short grace period to return. */
export function useCoyoteHover(
  container: () => HTMLElement | undefined,
  selector = "[data-coyote]",
  graceMs = 140,
): void {
  onSettled(() => {
    const root = container()
    if (!root) return
    const opened = new Set<HTMLElement>()
    const timers = new Map<HTMLElement, ReturnType<typeof setTimeout>>()
    const hovered = new Set<HTMLElement>()
    const itemFrom = (target: EventTarget | null) => {
      const item = target instanceof Element ? target.closest<HTMLElement>(selector) : null
      return item && root.contains(item) ? item : null
    }
    const cancel = (item: HTMLElement) => {
      clearTimeout(timers.get(item))
      timers.delete(item)
    }
    const open = (item: HTMLElement) => {
      cancel(item)
      opened.add(item)
      item.dataset.coyoteOpen = "true"
    }
    const close = (item: HTMLElement) => {
      cancel(item)
      timers.set(
        item,
        setTimeout(() => {
          timers.delete(item)
          if (hovered.has(item) || item.contains(document.activeElement)) return
          delete item.dataset.coyoteOpen
          opened.delete(item)
        }, graceMs),
      )
    }
    const enter = (event: PointerEvent) => {
      if (event.pointerType === "touch") return
      const item = itemFrom(event.target)
      if (item !== event.target || !item) return
      hovered.add(item)
      open(item)
    }
    const leave = (event: PointerEvent) => {
      if (event.pointerType === "touch") return
      const item = itemFrom(event.target)
      if (item !== event.target || !item) return
      hovered.delete(item)
      close(item)
    }
    const focusIn = (event: FocusEvent) => {
      const item = itemFrom(event.target)
      if (!item) return
      if ((event.target as Element).matches(":focus-visible")) open(item)
      else if (opened.has(item)) cancel(item)
    }
    const focusOut = (event: FocusEvent) => {
      const item = itemFrom(event.target)
      if (item && opened.has(item) && !item.contains(event.relatedTarget as Node | null)) close(item)
    }
    const hover = !matchMedia("(pointer: coarse)").matches
    if (hover) {
      root.addEventListener("pointerenter", enter, true)
      root.addEventListener("pointerleave", leave, true)
    }
    root.addEventListener("focusin", focusIn)
    root.addEventListener("focusout", focusOut)
    return () => {
      root.removeEventListener("pointerenter", enter, true)
      root.removeEventListener("pointerleave", leave, true)
      root.removeEventListener("focusin", focusIn)
      root.removeEventListener("focusout", focusOut)
      for (const timer of timers.values()) clearTimeout(timer)
      for (const item of opened) delete item.dataset.coyoteOpen
    }
  })
}

/** One-shot, viewport-batched entrances; content is visible until observation is ready. */
export function useScrollReveal(container: () => HTMLElement | undefined, selector = "[data-reveal]"): void {
  onSettled(() => {
    const root = container()
    if (!root) return
    const elements = [...root.querySelectorAll<HTMLElement>(selector)]
    const reveal = (el: HTMLElement, index = 0) => {
      el.style.setProperty("--reveal-i", String(Math.min(index, 7)))
      el.dataset.revealed = "true"
    }
    if (prefersReducedMotion() || typeof IntersectionObserver === "undefined") {
      for (const el of elements) reveal(el)
      return
    }
    const remaining = new Set(elements.filter((el) => el.dataset.revealed !== "true"))
    let frame: number | undefined
    const stop = () => {
      observer.disconnect()
      window.removeEventListener("scroll", scheduleScan)
      window.removeEventListener("resize", scheduleScan)
      if (frame !== undefined) cancelAnimationFrame(frame)
      frame = undefined
    }
    const revealRemaining = (el: HTMLElement, index = 0) => {
      if (!remaining.delete(el)) return
      reveal(el, index)
      observer.unobserve(el)
      if (!remaining.size) stop()
    }
    const observer = new IntersectionObserver(
      (entries) => {
        let index = 0
        for (const entry of entries) {
          const el = entry.target as HTMLElement
          if (entry.isIntersecting && remaining.has(el)) revealRemaining(el, index++)
        }
      },
      { rootMargin: "0px 0px 12% 0px", threshold: 0.01 },
    )
    // Fast scroll jumps can pass an entire element between observer samples.
    const scan = () => {
      frame = undefined
      const edge = window.innerHeight * 1.04
      const visible = [...remaining].filter((el) => el.getBoundingClientRect().top <= edge)
      visible.forEach(revealRemaining)
    }
    const scheduleScan = () => {
      if (remaining.size && frame === undefined) frame = requestAnimationFrame(scan)
    }
    for (const el of remaining) observer.observe(el)
    window.addEventListener("scroll", scheduleScan, { passive: true })
    window.addEventListener("resize", scheduleScan, { passive: true })
    scan()
    if (!remaining.size) stop()
    root.dataset.revealArmed = "true"

    // Keyboard and agent focus must never land on invisible controls.
    const focusIn = (event: FocusEvent) => {
      const el = (event.target as Element | null)?.closest<HTMLElement>(selector)
      if (el) revealRemaining(el)
    }
    const motion = matchMedia("(prefers-reduced-motion: reduce)")
    const syncMotion = () => {
      if (!motion.matches) return
      for (const el of remaining) revealRemaining(el)
      stop()
      delete root.dataset.revealArmed
    }
    root.addEventListener("focusin", focusIn)
    motion.addEventListener("change", syncMotion)
    return () => {
      stop()
      root.removeEventListener("focusin", focusIn)
      motion.removeEventListener("change", syncMotion)
      delete root.dataset.revealArmed
    }
  })
}

/** Gate ambient choreography on visibility, tab focus and motion preference. */
export function useVisibleMotion(container: () => HTMLElement | undefined, apply: (active: boolean) => void): void {
  onSettled(() => {
    const root = container()
    if (!root) return
    const motion = matchMedia("(prefers-reduced-motion: reduce)")
    let visible = false
    let active = false
    const sync = () => {
      const next = visible && !document.hidden && !motion.matches
      root.dataset.homeMotion = next ? "running" : "paused"
      if (next !== active) {
        active = next
        apply(next)
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    })
    observer.observe(root)
    document.addEventListener("visibilitychange", sync)
    motion.addEventListener("change", sync)
    sync()
    return () => {
      observer.disconnect()
      document.removeEventListener("visibilitychange", sync)
      motion.removeEventListener("change", sync)
      if (active) apply(false)
    }
  })
}

/** Reuse the surface at its new bounds, starting from the current visual frame. */
export function flipHomeSurface(el: HTMLElement, from: DOMRect, keyboard = false): void {
  for (const animation of el.getAnimations()) animation.cancel()
  if (prefersReducedMotion()) {
    el.animate([{ opacity: 0.65 }, { opacity: 1 }], { duration: 150 })
    return
  }
  const to = el.getBoundingClientRect()
  if (!to.width || !to.height) return
  el.animate(
    [
      {
        transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`,
      },
      { transform: "none" },
    ],
    { duration: homeMotionDuration(el, keyboard), easing: "cubic-bezier(.32,.72,0,1)" },
  )
}

export function homeMotionDuration(el: HTMLElement, keyboard = false): number {
  if (prefersReducedMotion()) return 150
  const token = getComputedStyle(el)
    .getPropertyValue(keyboard ? "--sd-duration" : "--sd-duration-slow")
    .trim()
  const duration = token.endsWith("ms") ? Number.parseFloat(token) : Number.parseFloat(token) * 1000
  return Number.isFinite(duration) ? duration : 300
}

/** Leave failed clipboard writes selected for the platform's native copy shortcut. */
export function selectHomeText(el?: HTMLElement): void {
  if (!el) return
  el.focus({ preventScroll: true })
  const range = document.createRange()
  range.selectNodeContents(el)
  const selection = window.getSelection()
  selection?.removeAllRanges()
  selection?.addRange(range)
}

/** Pointer input is always measured against the untransformed stage, not its artwork.
 * Leaving gets a short grace period; crossing a transformed child cannot reset the state. */
export function useHomePointer(
  container: () => HTMLElement | undefined,
  apply?: (point?: { x: number; y: number }) => void,
): void {
  onSettled(() => {
    const root = container()
    if (!root) return
    const motion = matchMedia("(prefers-reduced-motion: reduce), (pointer: coarse)")
    let leaveTimer: ReturnType<typeof setTimeout> | undefined
    let inside = false
    const reset = () => {
      clearTimeout(leaveTimer)
      leaveTimer = undefined
      inside = false
      root.style.setProperty("--home-pointer-x", "0")
      root.style.setProperty("--home-pointer-y", "0")
      apply?.()
    }
    const leave = () => {
      if (inside && leaveTimer === undefined) leaveTimer = setTimeout(reset, 120)
    }
    const move = (event: PointerEvent) => {
      if (document.hidden || event.pointerType !== "mouse") return
      const rect = root.getBoundingClientRect()
      const x = event.clientX - rect.left
      const y = event.clientY - rect.top
      if (x < 0 || y < 0 || x >= rect.width || y >= rect.height) {
        leave()
        return
      }
      inside = true
      clearTimeout(leaveTimer)
      leaveTimer = undefined
      apply?.({ x, y })
      if (motion.matches) return
      root.style.setProperty("--home-pointer-x", String((x / rect.width) * 2 - 1))
      root.style.setProperty("--home-pointer-y", String((y / rect.height) * 2 - 1))
    }
    window.addEventListener("pointermove", move, { passive: true })
    document.documentElement.addEventListener("pointerleave", leave)
    window.addEventListener("pointercancel", reset)
    window.addEventListener("blur", reset)
    motion.addEventListener("change", reset)
    document.addEventListener("visibilitychange", reset)
    return () => {
      reset()
      window.removeEventListener("pointermove", move)
      document.documentElement.removeEventListener("pointerleave", leave)
      window.removeEventListener("pointercancel", reset)
      window.removeEventListener("blur", reset)
      motion.removeEventListener("change", reset)
      document.removeEventListener("visibilitychange", reset)
    }
  })
}
