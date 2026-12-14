import { onSettled } from "solid-js"
import { prefersReducedMotion } from "./motion"

export interface Linearizer {
  next(): number
  current(): number
  isCurrent(token: number): boolean
}

export function createLinearizer(): Linearizer {
  let seq = 0
  return {
    next: () => ++seq,
    current: () => seq,
    isCurrent: (token) => token === seq,
  }
}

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
      { rootMargin: "0px 0px 45% 0px", threshold: 0.01 },
    )
    const scan = () => {
      frame = undefined
      const edge = window.innerHeight * 1.45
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
    const observer = new IntersectionObserver((entries) => {
      visible = entries.at(-1)!.isIntersecting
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

export function homeMotionDuration(el: HTMLElement, keyboard = false): number {
  if (prefersReducedMotion()) return 150
  const token = getComputedStyle(el)
    .getPropertyValue(keyboard ? "--sd-duration" : "--sd-duration-slow")
    .trim()
  const duration = token.endsWith("ms") ? Number.parseFloat(token) : Number.parseFloat(token) * 1000
  return Number.isFinite(duration) ? duration : 300
}

export function selectHomeText(el?: HTMLElement): void {
  if (!el) return
  el.focus({ preventScroll: true })
  const range = document.createRange()
  range.selectNodeContents(el)
  const selection = window.getSelection()
  selection?.removeAllRanges()
  selection?.addRange(range)
}
