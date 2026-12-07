export type ScrollRevealEffect = "rise" | "scale" | "tilt" | "fade"
export type ScrollRevealDirection = "up" | "down" | "left" | "right"
export type ScrollRevealLayout = "masonry" | "grid" | "stack"
export type ScrollRevealRatio = "landscape" | "portrait" | "square" | "wide"
export type ScrollRevealReplayPhase = "a" | "b"

export type ScrollRevealMeta = {
  label: string
  value: string
}

export type ScrollRevealCardBase = {
  id: string
  title: string
  category?: string
  note?: string
  ratio?: ScrollRevealRatio
  span?: 1 | 2
  tall?: boolean
  stagger?: number
  effect?: ScrollRevealEffect
  direction?: ScrollRevealDirection
  meta?: ScrollRevealMeta[]
}

export type ScrollRevealChapterBase<TCard extends ScrollRevealCardBase = ScrollRevealCardBase> = {
  id: string
  index: string
  title: string
  summary?: string
  layout?: ScrollRevealLayout
  items: TCard[]
}

export const SCROLL_REVEAL_EFFECTS: readonly { value: ScrollRevealEffect; label: string }[] = [
  { value: "rise", label: "Rise" },
  { value: "scale", label: "Scale" },
  { value: "tilt", label: "Tilt" },
  { value: "fade", label: "Fade" },
]

export const SCROLL_REVEAL_DIRECTIONS: readonly { value: ScrollRevealDirection; label: string }[] = [
  { value: "up", label: "Up" },
  { value: "down", label: "Down" },
  { value: "left", label: "Left" },
  { value: "right", label: "Right" },
]

/** Runtime guard for supported reveal effects. */
export function isScrollRevealEffect(value: string | null | undefined): value is ScrollRevealEffect {
  return value === "rise" || value === "scale" || value === "tilt" || value === "fade"
}

/** Runtime guard for supported reveal directions. */
export function isScrollRevealDirection(value: string | null | undefined): value is ScrollRevealDirection {
  return value === "up" || value === "down" || value === "left" || value === "right"
}

/** Alternate between two CSS keyframe replay cycles so replays retrigger without timers. */
export function nextReplayPhase(current: ScrollRevealReplayPhase | undefined): ScrollRevealReplayPhase {
  return current === "a" ? "b" : "a"
}

/** Clamp a stagger slot to 0..5 so sibling items cascade without delaying below-fold settles. */
export function clampRevealStagger(stagger: number | undefined, fallbackIndex = 0): number {
  const raw = stagger === undefined ? fallbackIndex % 3 : Math.trunc(stagger)
  return Math.min(Math.max(raw, 0), 5)
}

/** Resolve an active chapter id against the supplied chapters, falling back to the first chapter. */
export function resolveChapterId(chapters: readonly { id: string }[], id: string | undefined): string {
  if (!chapters.length) return ""
  if (id && chapters.some((chapter) => chapter.id === id)) return id
  return chapters[0].id
}

/** Resolve the 0-based index of a chapter id. */
export function resolveChapterIndex(chapters: readonly { id: string }[], id: string | undefined): number {
  if (!chapters.length || !id) return 0
  const index = chapters.findIndex((chapter) => chapter.id === id)
  return index >= 0 ? index : 0
}

/** Format a zero-padded chapter counter like `"01 / 03"`. */
export function formatChapterCounter(index: number, total: number): string {
  if (total <= 0) return "00 / 00"
  const width = Math.max(2, String(total).length)
  const clamped = Math.min(Math.max(Math.trunc(index), 0), total - 1)
  return `${String(clamped + 1).padStart(width, "0")} / ${String(total).padStart(width, "0")}`
}

/** Check reduced-motion preference when choosing native smooth vs instant chapter scrolling. */
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

/** Scroll a ScrollRevealViewport container to a named chapter anchor without scroll hijacking. */
export function scrollViewportToChapter(viewport: HTMLElement | null | undefined, chapterId: string): void {
  if (!viewport || !chapterId) return
  const chapters = viewport.querySelectorAll<HTMLElement>("[data-sd-reveal-chapter]")
  let target: HTMLElement | null = null
  for (const el of chapters) {
    if (el.getAttribute("data-sd-reveal-chapter") === chapterId) {
      target = el
      break
    }
  }
  if (!target) return
  const viewportRect = viewport.getBoundingClientRect()
  const targetRect = target.getBoundingClientRect()
  const paddingTop = Number.parseFloat(getComputedStyle(viewport).paddingTop) || 0
  const top = Math.max(0, Math.round(targetRect.top - viewportRect.top + viewport.scrollTop - paddingTop))
  viewport.scrollTo({
    top,
    behavior: prefersReducedMotion() ? "auto" : "smooth",
  })
}
