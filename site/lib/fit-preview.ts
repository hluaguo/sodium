import { observeBentoContent } from "@/lib/sodium-bento-layout"

type FitOptions = {
  /** Minimum layout canvas, before scaling. Fluid examples can keep their desktop layout. */
  layoutWidth: number
  /** Catalog tiles have a fixed height on wider screens; detail stages grow with their content. */
  bounded?: () => boolean
  maxLayoutWidth?: number
  onMeasure?: (content: HTMLElement) => void
  reserveHeight?: boolean
}

/** Keep the live DOM at layout size while reserving just its fitted visual footprint.
 * Native top-layer popups escape the stage; no clone or interaction proxy is needed. */
export function fitPreview(frame: HTMLElement, content: HTMLElement, options: FitOptions) {
  let raf = 0
  let scale = 1
  let reservedHeight = 0
  let previousWidth = 0
  let previousHeight = 0
  let previousChild: Element | null = null
  let locked = false
  let widthScale = 1
  let center = 0
  const update = () => {
    raf = 0
    const available = frame.clientWidth
    if (!available) return
    const child = content.firstElementChild
    const boundedHeight = options.bounded?.() ? frame.clientHeight : 0
    const resized = previousWidth !== available || previousHeight !== boundedHeight || previousChild !== child
    if (resized) locked = false
    const remeasure = !locked
    previousWidth = available
    previousHeight = boundedHeight
    previousChild = child
    const width = Math.min(options.maxLayoutWidth ?? Infinity, Math.max(available, options.layoutWidth))
    content.style.width = `${width}px`

    // The canvas can contain a small button or a full-width application. Measure
    // its children, not the empty space around them, so small controls stay 1:1.
    const canvas = content.getBoundingClientRect()
    let left = Infinity
    let right = -Infinity
    for (const child of content.children) {
      if (!(child instanceof HTMLElement) || !child.offsetWidth || !child.offsetHeight) continue
      // Top-layer overlays use viewport coordinates and don't occupy space on the canvas.
      if (child.matches(":popover-open, :modal")) continue
      const rect = child.getBoundingClientRect()
      const start = (rect.left - canvas.left) / scale
      left = Math.min(left, start)
      right = Math.max(right, start + rect.width / scale)
      if (getComputedStyle(child).overflowX === "visible") right = Math.max(right, start + child.scrollWidth)
    }
    const naturalWidth = Number.isFinite(left) ? Math.max(1, right - left) : width
    if (remeasure) center = Number.isFinite(left) ? (left + right) / 2 : width / 2
    let naturalHeight = Math.max(1, content.offsetHeight)
    if (options.reserveHeight) {
      reservedHeight = Math.max(reservedHeight, naturalHeight)
      naturalHeight = reservedHeight
      content.style.minHeight = `${reservedHeight}px`
    }

    // Four pixels of breathing room on each edge for focus rings.
    if (remeasure) {
      widthScale = Math.min(1, Math.max(1, available - 8) / naturalWidth)
      const heightScale = boundedHeight ? Math.max(1, boundedHeight - 8) / naturalHeight : 1
      scale = Math.min(widthScale, heightScale)
    }
    frame.style.setProperty("--fit-height", `${Math.ceil(naturalHeight * widthScale) + 8}px`)
    // When the frame's height follows the content, pin the content to its top edge.
    // Centering would move it by half of every height change, and since the frame
    // catches up a frame later, a growing disclosure would bounce on every frame.
    const pinned = !boundedHeight
    content.style.top = pinned ? "4px" : ""
    content.style.transformOrigin = pinned ? "50% 0" : ""
    content.style.transform = `translate(-50%, ${pinned ? "0" : "-50%"}) translateX(${(width / 2 - center) * scale}px) scale(${scale})`
    if (remeasure) options.onMeasure?.(content)
  }
  const schedule = () => {
    if (!raf) raf = requestAnimationFrame(update)
  }
  const observer = new ResizeObserver(schedule)
  observer.observe(frame)
  const stop = observeBentoContent(content, observer)
  // Allow lazy examples and fonts to settle before the first input. Once the
  // visitor takes control, content-driven observations cannot shrink or recenter
  // the surface. Frame/viewport changes remain a new layout constraint.
  const lock = () => {
    locked = true
  }
  content.addEventListener("pointerdown", lock, true)
  content.addEventListener("keydown", lock, true)
  content.addEventListener("input", lock, true)
  schedule()
  return () => {
    cancelAnimationFrame(raf)
    observer.disconnect()
    stop()
    content.removeEventListener("pointerdown", lock, true)
    content.removeEventListener("keydown", lock, true)
    content.removeEventListener("input", lock, true)
  }
}
