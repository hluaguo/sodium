import { previewDemos } from "./examples"
import { observeBentoContent } from "@/lib/sodium-bento-layout"
import { previewCorners } from "./preview-radius"
import "./fit-preview.css"

type FitOptions = {
  layoutWidth: number
  mobileLayoutWidth?: number
  bounded?: () => boolean
  maxLayoutWidth?: number
  onMeasure?: (content: HTMLElement) => void
  reserveHeight?: boolean
  cornerInset?: number
  measurementKey?: string
  initialHeight?: number
}

const MOBILE_MIN_SCALE = 0.8
const previewHeights = new Map<string, number>()

const warmed = new Set<string>()
export const previewReady = (name: string) => warmed.has(name) || !previewDemos[name]
export function preloadPreview(name: string) {
  return (
    previewDemos[name]?.preload().then(
      () => {
        warmed.add(name)
      },
      () => {},
    ) ?? Promise.resolve()
  )
}

type FitJob = {
  readFrame: () => boolean
  writeWidth: () => void
  readContent: () => void
  writeLayout: () => void
  applyCorners: () => void
}

const dirtyJobs = new Set<FitJob>()
let batchRaf = 0

function flushJobs() {
  batchRaf = 0
  if (!dirtyJobs.size) return
  const jobs = [...dirtyJobs]
  dirtyJobs.clear()
  const active: FitJob[] = []
  for (const job of jobs) if (job.readFrame()) active.push(job)
  if (!active.length) return
  for (const job of active) job.writeWidth()
  for (const job of active) job.readContent()
  for (const job of active) job.writeLayout()
  for (const job of active) job.applyCorners()
}

function scheduleJob(job: FitJob) {
  dirtyJobs.add(job)
  if (!batchRaf) batchRaf = requestAnimationFrame(flushJobs)
}

const sharedMobileQuery = typeof matchMedia === "function" ? matchMedia("(width < 680px)") : undefined

export function fitPreview(frame: HTMLElement, content: HTMLElement, options: FitOptions) {
  const matchCorners = previewCorners(content)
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
  let offsetY = 0

  let available = 0
  let mobile = false
  let boundedHeight = 0
  let remeasure = false
  let width = 0
  let key: string | undefined
  let clearMinHeight = false
  let naturalWidth = 0
  let naturalHeight = 0
  let active = true

  const job: FitJob = {
    readFrame() {
      if (!active || !frame.isConnected) return false
      available = frame.clientWidth
      if (!available) return false
      mobile = sharedMobileQuery?.matches ?? false
      const child = content.firstElementChild
      key = options.measurementKey && `${options.measurementKey}:${available}`
      if (!child || child.hasAttribute("data-preview-loading")) {
        const estimate = (key && previewHeights.get(key)) || options.initialHeight
        if (estimate) frame.style.setProperty("--fit-height", `${estimate}px`)
        return false
      }
      boundedHeight = !mobile && options.bounded?.() ? frame.clientHeight : 0
      const resized =
        previousWidth !== available ||
        previousHeight !== boundedHeight ||
        previousChild !== child ||
        previousMobile !== mobile
      if (resized) locked = false
      clearMinHeight = (mobile || previousMobile) && (previousWidth !== available || previousMobile !== mobile)
      if (clearMinHeight) reservedHeight = 0
      remeasure = !locked
      previousWidth = available
      previousHeight = boundedHeight
      previousChild = child
      previousMobile = mobile
      width = Math.min(
        options.maxLayoutWidth ?? Infinity,
        mobile ? Math.max(1, available - 8, options.mobileLayoutWidth ?? 0) : Math.max(available, options.layoutWidth),
      )
      return true
    },
    writeWidth() {
      if (clearMinHeight && content.style.minHeight) content.style.minHeight = ""
      const nextWidth = `${width}px`
      if (content.style.width !== nextWidth) content.style.width = nextWidth
    },
    readContent() {
      const canvas = content.getBoundingClientRect()
      let left = Infinity
      let right = -Infinity
      for (const child of content.children) {
        if (!(child instanceof HTMLElement) || !child.offsetWidth || !child.offsetHeight) continue
        if (child.matches(":popover-open, :modal")) continue
        const rect = child.getBoundingClientRect()
        const start = (rect.left - canvas.left) / scale
        left = Math.min(left, start)
        right = Math.max(right, start + rect.width / scale)
        if (child.scrollWidth > child.clientWidth && getComputedStyle(child).overflowX === "visible")
          right = Math.max(right, start + child.scrollWidth)
      }
      naturalWidth = Number.isFinite(left) ? Math.max(1, right - left) : width
      if (remeasure) {
        center = Number.isFinite(left) ? (left + right) / 2 : width / 2
        leftEdge = Number.isFinite(left) ? left : 0
      }
      naturalHeight = Math.max(1, content.offsetHeight)
      if (options.reserveHeight) {
        reservedHeight = Math.max(reservedHeight, naturalHeight)
        naturalHeight = reservedHeight
      }
    },
    writeLayout() {
      if (options.reserveHeight) {
        const nextMin = `${reservedHeight}px`
        if (content.style.minHeight !== nextMin) content.style.minHeight = nextMin
      }
      if (remeasure) {
        widthScale = Math.min(1, Math.max(1, available - 8) / naturalWidth)
        const heightScale = boundedHeight ? Math.max(1, boundedHeight - 8) / naturalHeight : 1
        scrolling = mobile && widthScale < MOBILE_MIN_SCALE
        if (scrolling) widthScale = 1
        scale = Math.min(widthScale, heightScale)
        const inset = options.cornerInset ?? 0
        offsetY = naturalWidth * scale > available - inset * 2 ? inset : 0
        if (boundedHeight && offsetY) {
          scale = Math.min(scale, Math.max(1, boundedHeight - 8 - offsetY) / naturalHeight)
          offsetY = Math.max(0, offsetY + 4 - (boundedHeight - naturalHeight * scale) / 2)
        }
      }
      frame.toggleAttribute("data-fit-scroll", scrolling)
      if (scrolling) frame.style.setProperty("--fit-scroll-end", `${Math.ceil(naturalWidth) + 4}px`)
      else frame.style.removeProperty("--fit-scroll-end")
      const pinned = !boundedHeight
      content.style.top = pinned ? `${4 + offsetY}px` : offsetY ? `calc(50% + ${offsetY}px)` : ""
      content.style.left = scrolling ? "0" : ""
      content.style.transformOrigin = scrolling ? "0 0" : pinned ? "50% 0" : ""
      content.style.transform = scrolling
        ? `translateX(${4 - leftEdge}px)`
        : `translate(-50%, ${pinned ? "0" : "-50%"}) translateX(${(width / 2 - center) * scale}px) scale(${scale})`
      const scrollbarHeight = scrolling ? frame.offsetHeight - frame.clientHeight : 0
      const fittedHeight = Math.ceil(naturalHeight * widthScale) + 8 + scrollbarHeight + (pinned ? offsetY : 0)
      frame.style.setProperty("--fit-height", `${fittedHeight}px`)
      if (key && !boundedHeight) previewHeights.set(key, fittedHeight)
      if (remeasure) options.onMeasure?.(content)
    },
    applyCorners() {
      matchCorners(scale)
    },
  }

  const schedule = () => {
    if (active) scheduleJob(job)
  }
  const observer = new ResizeObserver(schedule)
  observer.observe(frame)
  sharedMobileQuery?.addEventListener("change", schedule)
  const stop = observeBentoContent(content, observer)
  const lock = () => {
    locked = true
  }
  content.addEventListener("pointerdown", lock, true)
  content.addEventListener("keydown", lock, true)
  content.addEventListener("input", lock, true)
  const mounted = new MutationObserver(schedule)
  mounted.observe(content, { childList: true })
  const child = content.firstElementChild
  if (!child || child.hasAttribute("data-preview-loading")) {
    if (options.initialHeight) frame.style.setProperty("--fit-height", `${options.initialHeight}px`)
  } else {
    schedule()
  }
  return () => {
    active = false
    dirtyJobs.delete(job)
    mounted.disconnect()
    observer.disconnect()
    sharedMobileQuery?.removeEventListener("change", schedule)
    stop()
    content.removeEventListener("pointerdown", lock, true)
    content.removeEventListener("keydown", lock, true)
    content.removeEventListener("input", lock, true)
  }
}
