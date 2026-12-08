import { createEffect, flush, onSettled } from "solid-js"

/** Site-only motion helpers. Components animate with CSS alone. */

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => { finished: Promise<void> }
}

export const prefersReducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches

const taggedVtElements = new Set<HTMLElement>()
let navigationVersion = 0

function clearVtTags() {
  for (const el of taggedVtElements) {
    el.style.viewTransitionName = ""
  }
  taggedVtElements.clear()
}

function findVisible(selector: string): HTMLElement | null {
  for (const el of document.querySelectorAll<HTMLElement>(selector)) {
    const r = el.getBoundingClientRect()
    if (r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight) {
      return el
    }
  }
  return document.querySelector<HTMLElement>(selector)
}

function tagSharedElements(key?: string) {
  if (!key) return
  const escaped = CSS.escape(key)
  const titleEl = findVisible(`[data-vt-title="${escaped}"]`)
  if (titleEl) {
    titleEl.style.viewTransitionName = "sd-vt-title"
    taggedVtElements.add(titleEl)
  }
  const mediaEl = findVisible(`[data-vt-media="${escaped}"]`)
  if (mediaEl) {
    mediaEl.style.viewTransitionName = "sd-vt-media"
    taggedVtElements.add(mediaEl)
  }
}

/**
 * Runs a DOM update inside a view transition, when the browser has them.
 * `kind` lands on <html data-vt> for the transition, so CSS can pick an animation.
 * Optional `sharedKey` temporarily tags matching `[data-vt-title]` / `[data-vt-media]`
 * elements across the old and new views so titles and thumbnails morph continuously.
 */
export function withViewTransition(update: () => void, kind = "page", sharedKey?: string) {
  const version = ++navigationVersion
  const doc = document as ViewTransitionDocument
  clearVtTags()
  if (!doc.startViewTransition || prefersReducedMotion()) {
    delete document.documentElement.dataset.vt
    update()
    return
  }
  const root = document.documentElement
  root.dataset.vt = kind
  tagSharedElements(sharedKey)
  const transition = doc.startViewTransition(() => {
    if (version !== navigationVersion) return
    clearVtTags()
    update()
    flush()
    tagSharedElements(sharedKey)
  })
  void transition.finished.finally(() => {
    if (version !== navigationVersion) return
    clearVtTags()
    if (root.dataset.vt === kind) delete root.dataset.vt
  })
}

const indicatorAnims = new WeakMap<HTMLElement, Animation>()

function durationMs(value: string, fallback = 300) {
  const token = value.trim()
  const n = Number.parseFloat(token)
  if (!Number.isFinite(n)) return fallback
  return token.endsWith("ms") ? n : token.endsWith("s") ? n * 1000 : n
}

/**
 * Moves an indicator element onto the active item of a nav or segmented group,
 * gliding via transform-only FLIP with a subtle horizontal stretch-and-settle
 * (~15% cross-axis compression at peak travel). Pass `immediate = true` for
 * static exemptions such as window resize.
 */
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
    // Cancel any in-flight WAAPI animation AFTER reading its current visual rect
    // so interrupted switches resume seamlessly from the current frame.
    indicatorAnims.get(indicator)?.cancel()
    indicatorAnims.delete(indicator)

    let x = active.offsetLeft
    let y = active.offsetTop
    // A nested disclosure can introduce another offset parent. Convert its
    // coordinates to the same scroll space used by direct rail children.
    if (active.offsetParent !== nav) {
      const bounds = nav.getBoundingClientRect()
      const target = active.getBoundingClientRect()
      x = target.left - bounds.left - nav.clientLeft + nav.scrollLeft
      y = target.top - bounds.top - nav.clientTop + nav.scrollTop
    }
    const w = active.offsetWidth
    const h = active.offsetHeight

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

/**
 * Glides an indicator onto whichever item the mouse or keyboard focus is on,
 * then back to the current item (or out of sight) when it leaves. The topnav
 * and the blocks index use it; touch never triggers it.
 */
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
    const over = (event: PointerEvent) => event.pointerType === "mouse" && go(itemFrom(event.target))
    const leave = () => go(null)
    const focusIn = (event: FocusEvent) =>
      (event.target as HTMLElement).matches(":focus-visible") && go(itemFrom(event.target))
    const focusOut = (event: FocusEvent) => !el.contains(event.relatedTarget as Node | null) && go(null)
    el.addEventListener("pointerover", over)
    el.addEventListener("pointerleave", leave)
    el.addEventListener("focusin", focusIn)
    el.addEventListener("focusout", focusOut)
    return () => {
      el.removeEventListener("pointerover", over)
      el.removeEventListener("pointerleave", leave)
      el.removeEventListener("focusin", focusIn)
      el.removeEventListener("focusout", focusOut)
    }
  })
}

/**
 * Attaches `slideIndicator` to a reactive segmented group, keeping resize
 * updates instant (static exemption) and state transitions continuous.
 */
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
    const frame = requestAnimationFrame(sync)
    return () => {
      cancelAnimationFrame(frame)
      ro.disconnect()
    }
  })
  createEffect(track, () => {
    const el = container()
    const ind = indicator()
    if (el && ind) {
      requestAnimationFrame(() => {
        if (el.isConnected && ind.isConnected) slideIndicator(el, ind, selector)()
      })
    }
  })
}

/** One non-interactive lens per gallery. Only its transform changes as the pointer moves. */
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
    const clear = () => {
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
      card = (event.target as Element).closest<HTMLElement>("[data-spotlight]")
      if (!card || !root.contains(card)) return clear()
      x = event.clientX
      y = event.clientY
      if (!frame) frame = requestAnimationFrame(paint)
    }
    const sync = () => {
      clear()
      if (enabled.matches) root.addEventListener("pointermove", move)
      else root.removeEventListener("pointermove", move)
    }
    sync()
    enabled.addEventListener("change", sync)
    root.addEventListener("pointerleave", clear)
    window.addEventListener("scroll", clear, true)
    return () => {
      clear()
      root.removeEventListener("pointerleave", clear)
      root.removeEventListener("pointermove", move)
      enabled.removeEventListener("change", sync)
      window.removeEventListener("scroll", clear, true)
    }
  })
}
