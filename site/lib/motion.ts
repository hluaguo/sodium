import { createEffect, onSettled } from "solid-js"
import { flipKeyed } from "@/lib/sodium-flip"

export const prefersReducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches

const indicatorAnims = new WeakMap<HTMLElement, Animation>()
const hoverExitDelay = 120

function durationMs(value: string, fallback = 300) {
  const token = value.trim()
  const n = Number.parseFloat(token)
  if (!Number.isFinite(n)) return fallback
  return token.endsWith("ms") ? n : token.endsWith("s") ? n * 1000 : n
}

export function slideIndicator(nav: HTMLElement, indicator: HTMLElement, selector = '[aria-current="page"]') {
  return (immediate = false) => {
    const active = nav.querySelector<HTMLElement>(selector)
    if (!active) {
      indicatorAnims.get(indicator)?.cancel()
      indicator.style.opacity = "0"
      return
    }
    const skip = immediate || indicator.style.opacity !== "1" || prefersReducedMotion()
    const from = skip ? undefined : indicator.getBoundingClientRect()
    indicatorAnims.get(indicator)?.cancel()
    indicatorAnims.delete(indicator)

    const bounds = nav.getBoundingClientRect()
    const target = active.getBoundingClientRect()
    const x = target.left - bounds.left - nav.clientLeft + nav.scrollLeft
    const y = target.top - bounds.top - nav.clientTop + nav.scrollTop
    const w = target.width
    const h = target.height

    indicator.style.transition = "none"
    indicator.style.setProperty("--x", `${x}px`)
    indicator.style.setProperty("--y", `${y}px`)
    indicator.style.setProperty("--w", `${w}px`)
    indicator.style.setProperty("--h", `${h}px`)
    indicator.style.setProperty("--dx", "0px")
    indicator.style.setProperty("--dy", "0px")
    indicator.style.setProperty("--sx", "1")
    indicator.style.setProperty("--sy", "1")
    indicator.style.opacity = "1"

    if (from && from.width > 0 && from.height > 0 && w > 0 && h > 0) {
      const to = indicator.getBoundingClientRect()
      const dx = from.left - to.left
      const dy = from.top - to.top
      const sx = from.width / to.width
      const sy = from.height / to.height

      if (Math.abs(dx) >= 1 || Math.abs(dy) >= 1 || Math.abs(sx - 1) >= 0.01 || Math.abs(sy - 1) >= 0.01) {
        const style = getComputedStyle(indicator)
        const duration = durationMs(style.getPropertyValue("--sd-duration-spring"), 300)
        const easing = style.getPropertyValue("--sd-spring-soft").trim() || "cubic-bezier(0.32, 0.72, 0, 1)"
        const horizontal = Math.abs(dx) > 4 && Math.abs(dy) < 4

        const start = `translate3d(${x + dx}px, ${y + dy}px, 0) scale(${sx}, ${sy})`
        const end = `translate3d(${x}px, ${y}px, 0) scale(1, 1)`

        const keyframes: Keyframe[] = [{ transform: start }]
        if (horizontal) {
          const midSy = 0.85
          const midY = y + (h * (1 - midSy)) / 2
          const rawMidLeft = (dx > 0 ? 0.25 : 0.75) * dx
          const rawMidRight = (dx > 0 ? 0.75 : 0.25) * (from.right - to.right)
          const rawMidW = to.width + rawMidRight - rawMidLeft
          const maxW = Math.max(from.width, to.width) * 1.65
          const clampedW = Math.min(rawMidW, maxW)
          const centerX = rawMidLeft + rawMidW / 2
          const midLeft = centerX - clampedW / 2
          const midSx = Math.max(0.5, clampedW / to.width)
          keyframes.push({
            offset: 0.36,
            transform: `translate3d(${x + midLeft}px, ${midY}px, 0) scale(${midSx}, ${midSy})`,
          })
        }
        keyframes.push({ transform: end })

        indicator.style.transition = ""
        const anim = indicator.animate(keyframes, {
          duration,
          easing: CSS.supports("animation-timing-function", easing) ? easing : "cubic-bezier(0.32, 0.72, 0, 1)",
        })
        indicatorAnims.set(indicator, anim)
        const clear = () => {
          if (indicatorAnims.get(indicator) === anim) indicatorAnims.delete(indicator)
        }
        void anim.finished.then(clear, clear)
        return
      }
    }

    indicator.getBoundingClientRect()
    indicator.style.transition = ""
  }
}

export function useGlide(
  container: () => HTMLElement | undefined,
  indicator: () => HTMLElement | undefined,
  item = "a",
) {
  onSettled(() => {
    const el = container()
    const pill = indicator()
    if (!el || !pill) return
    let hovered: HTMLElement | null = null
    const layout = new ResizeObserver(() => {
      if (!hovered) return
      if (!el.contains(hovered)) go(null)
      else slideIndicator(el, pill, "[data-glide]")(true)
    })
    layout.observe(el)
    const go = (next: HTMLElement | null) => {
      if (next === hovered) return
      hovered?.removeAttribute("data-glide")
      hovered = next
      const appearing = pill.style.opacity !== "1"
      if (next) {
        next.setAttribute("data-glide", "")
        slideIndicator(el, pill, "[data-glide]")()
        if (appearing && !prefersReducedMotion()) {
          pill.animate([{ opacity: 0 }, { opacity: 1 }], {
            duration: durationMs(getComputedStyle(pill).getPropertyValue("--sd-duration-fast"), 150),
            easing: "ease-out",
          })
        }
      } else {
        slideIndicator(el, pill)()
      }
    }
    const itemFrom = (target: EventTarget | null) => {
      const found = (target as HTMLElement | null)?.closest?.<HTMLElement>(item) ?? null
      return found && el.contains(found) ? found : null
    }
    let exitTimer: ReturnType<typeof setTimeout> | undefined
    const cancelExit = () => clearTimeout(exitTimer)
    const over = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return
      cancelExit()
      const next = itemFrom(event.target)
      if (next) go(next)
    }
    const leave = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return
      cancelExit()
      exitTimer = setTimeout(() => go(null), hoverExitDelay)
    }
    const focusIn = (event: FocusEvent) => {
      if (!(event.target as HTMLElement).matches(":focus-visible")) return
      cancelExit()
      go(itemFrom(event.target))
    }
    const focusOut = (event: FocusEvent) => {
      if (el.contains(event.relatedTarget as Node | null)) return
      cancelExit()
      go(null)
    }
    el.addEventListener("pointerover", over)
    el.addEventListener("pointerleave", leave)
    el.addEventListener("focusin", focusIn)
    el.addEventListener("focusout", focusOut)
    return () => {
      cancelExit()
      layout.disconnect()
      el.removeEventListener("pointerover", over)
      el.removeEventListener("pointerleave", leave)
      el.removeEventListener("focusin", focusIn)
      el.removeEventListener("focusout", focusOut)
    }
  })
}

export function useSegmentedIndicator(
  container: () => HTMLElement | undefined,
  indicator: () => HTMLElement | undefined,
  track: () => unknown,
  selector = '[aria-pressed="true"]',
) {
  onSettled(() => {
    const el = container()
    const ind = indicator()
    if (!el || !ind) return
    const update = slideIndicator(el, ind, selector)
    const sync = () => update(true)
    const ro = new ResizeObserver(sync)
    ro.observe(el)
    let live = true
    void document.fonts?.ready.then(() => live && sync())
    const frame = requestAnimationFrame(sync)
    return () => {
      live = false
      cancelAnimationFrame(frame)
      ro.disconnect()
    }
  })
  createEffect(track, () => {
    const el = container()
    const ind = indicator()
    if (el && ind) {
      requestAnimationFrame(() => {
        if (!el.isConnected || !ind.isConnected) return
        const active = el.querySelector<HTMLElement>(selector)
        const wrapped =
          el.classList.contains("showcase-filters") &&
          !!active &&
          ind.style.opacity === "1" &&
          Math.abs(active.getBoundingClientRect().top - ind.getBoundingClientRect().top) > 4
        const narrow = el.classList.contains("showcase-filters") && matchMedia("(max-width: 760px)").matches
        if (narrow && active) {
          const bounds = el.getBoundingClientRect()
          const target = active.getBoundingClientRect()
          if (target.left < bounds.left || target.right > bounds.right) {
            el.scrollLeft += target.left - bounds.left - (bounds.width - target.width) / 2
          }
        }
        slideIndicator(el, ind, selector)(narrow || wrapped)
      })
    }
  })
}

export function useSpotlight(container: () => HTMLElement | undefined) {
  onSettled(() => {
    const root = container()
    if (!root) return
    const enabled = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)")
    const lens = document.createElement("span")
    lens.className = "card-spotlight"
    lens.setAttribute("aria-hidden", "true")
    lens.setAttribute("data-agent-hidden", "")
    let card: HTMLElement | null = null
    let frame = 0
    let x = 0
    let y = 0
    let exitTimer: ReturnType<typeof setTimeout> | undefined
    const cancelExit = () => clearTimeout(exitTimer)
    const clear = () => {
      cancelExit()
      cancelAnimationFrame(frame)
      frame = 0
      card = null
      lens.remove()
    }
    const paint = () => {
      frame = 0
      if (!card) return
      const rect = card.getBoundingClientRect()
      lens.style.setProperty("--spot-x", `${x - rect.left}px`)
      lens.style.setProperty("--spot-y", `${y - rect.top}px`)
      if (lens.parentNode !== card) card.append(lens)
    }
    const move = (event: PointerEvent) => {
      if (event.pointerType === "touch") return
      cancelExit()
      const next = (event.target as Element).closest<HTMLElement>("[data-spotlight]")
      if (!next || !root.contains(next)) {
        if (card && !root.contains(card)) clear()
        return
      }
      card = next
      x = event.clientX
      y = event.clientY
      if (!frame) frame = requestAnimationFrame(paint)
    }
    const leave = (event: PointerEvent) => {
      if (event.pointerType === "touch") return
      cancelExit()
      exitTimer = setTimeout(clear, hoverExitDelay)
    }
    const sync = () => {
      clear()
      if (enabled.matches) root.addEventListener("pointermove", move)
      else root.removeEventListener("pointermove", move)
    }
    sync()
    enabled.addEventListener("change", sync)
    root.addEventListener("pointerleave", leave)
    window.addEventListener("scroll", clear, true)
    return () => {
      clear()
      root.removeEventListener("pointerleave", leave)
      root.removeEventListener("pointermove", move)
      enabled.removeEventListener("change", sync)
      window.removeEventListener("scroll", clear, true)
    }
  })
}

export function flipVisibleCollection(container: HTMLElement | undefined, mutate: () => boolean) {
  if (!container) return mutate()
  const keyAttr = "data-collection-key"
  const marker = "data-collection-flip"
  const selector = `[${keyAttr}]`
  if (prefersReducedMotion()) return flipKeyed(container, selector, keyAttr, mutate)
  const first = new Map<HTMLElement, DOMRect>()
  const visible = (box: DOMRect) => box.bottom > 0 && box.top < innerHeight && box.right > 0 && box.left < innerWidth
  for (const el of container.querySelectorAll<HTMLElement>(selector)) {
    const rect = el.getBoundingClientRect()
    el.toggleAttribute(marker, visible(rect))
    if (visible(rect)) first.set(el, rect)
  }
  const observer = new MutationObserver(() => {
    observer.disconnect()
    for (const [el, before] of first) {
      if (!el.isConnected) continue
      const after = el.getBoundingClientRect()
      if (
        !visible(after) ||
        Math.hypot(after.x - before.x, after.y - before.y) > Math.min(innerWidth, innerHeight) * 0.75
      )
        el.removeAttribute(marker)
    }
  })
  observer.observe(container, { childList: true, subtree: true, attributes: true, attributeFilter: ["style"] })
  const changed = flipKeyed(container, `[${marker}]`, keyAttr, mutate, { attributes: ["style"] })
  if (!changed) observer.disconnect()
  else setTimeout(() => observer.disconnect(), 120)
  return changed
}
