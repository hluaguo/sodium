import { observeBentoContent } from "@/lib/sodium-bento-layout"

type FitOptions = {
  /** Minimum desktop layout canvas, before scaling. */
  layoutWidth: number
  /** Opt in to a larger mobile canvas only for examples that cannot reflow. */
  mobileLayoutWidth?: number
  /** Catalog tiles have a fixed height on wider screens; detail stages grow with their content. */
  bounded?: () => boolean
  maxLayoutWidth?: number
  onMeasure?: (content: HTMLElement) => void
  reserveHeight?: boolean
}

const MOBILE_MIN_SCALE = 0.8

/** Keep the live DOM at layout size while reserving just its fitted visual footprint.
 * Native top-layer popups escape the stage; no clone or interaction proxy is needed. */
export function fitPreview(frame: HTMLElement, content: HTMLElement, options: FitOptions) {
  // Match the catalog's unbounded single-column layout.
  const mobileViewport = matchMedia("(width < 680px)")
  let raf = 0
  let scale = 1
  let reservedHeight = 0
  let previousWidth = 0
  let previousHeight = 0
  let previousChild: Element | null = null
  let previousMobile = false
  let locked = false
  let widthScale = 1
  let center = 0
  let leftEdge = 0
  let scrolling = false
  const update = () => {
    raf = 0
    const available = frame.clientWidth
    if (!available) return
    const mobile = mobileViewport.matches
    const child = content.firstElementChild
    const boundedHeight = !mobile && options.bounded?.() ? frame.clientHeight : 0
    const resized =
      previousWidth !== available ||
      previousHeight !== boundedHeight ||
      previousChild !== child ||
      previousMobile !== mobile
    if (resized) locked = false
    if ((mobile || previousMobile) && (previousWidth !== available || previousMobile !== mobile)) {
      reservedHeight = 0
      content.style.minHeight = ""
    }
    const remeasure = !locked
    previousWidth = available
    previousHeight = boundedHeight
    previousChild = child
    previousMobile = mobile
    const width = Math.min(
      options.maxLayoutWidth ?? Infinity,
      mobile ? Math.max(1, available - 8, options.mobileLayoutWidth ?? 0) : Math.max(available, options.layoutWidth),
    )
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
    if (remeasure) {
      center = Number.isFinite(left) ? (left + right) / 2 : width / 2
      leftEdge = Number.isFinite(left) ? left : 0
    }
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
      // Prefer a local horizontal scroll at actual size to an unreadably tiny
      // application. Keep modest fitting for a genuinely oversized canvas.
      scrolling = mobile && widthScale < MOBILE_MIN_SCALE
      if (scrolling) widthScale = 1
      scale = Math.min(widthScale, heightScale)
    }
    frame.toggleAttribute("data-fit-scroll", scrolling)
    if (scrolling) frame.style.setProperty("--fit-scroll-end", `${Math.ceil(naturalWidth) + 4}px`)
    else frame.style.removeProperty("--fit-scroll-end")
    // When the frame's height follows the content, pin the content to its top edge.
    // Centering would move it by half of every height change, and since the frame
    // catches up a frame later, a growing disclosure would bounce on every frame.
    const pinned = !boundedHeight
    content.style.top = pinned ? "4px" : ""
    content.style.left = scrolling ? "0" : ""
    content.style.transformOrigin = scrolling ? "0 0" : pinned ? "50% 0" : ""
    content.style.transform = scrolling
      ? `translateX(${4 - leftEdge}px)`
      : `translate(-50%, ${pinned ? "0" : "-50%"}) translateX(${(width / 2 - center) * scale}px) scale(${scale})`
    const scrollbarHeight = scrolling ? frame.offsetHeight - frame.clientHeight : 0
    frame.style.setProperty("--fit-height", `${Math.ceil(naturalHeight * widthScale) + 8 + scrollbarHeight}px`)
    if (remeasure) options.onMeasure?.(content)
  }
  const schedule = () => {
    if (!raf) raf = requestAnimationFrame(update)
  }
  const observer = new ResizeObserver(schedule)
  observer.observe(frame)
  mobileViewport.addEventListener("change", schedule)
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
    mobileViewport.removeEventListener("change", schedule)
    stop()
    content.removeEventListener("pointerdown", lock, true)
    content.removeEventListener("keydown", lock, true)
    content.removeEventListener("input", lock, true)
  }
}
