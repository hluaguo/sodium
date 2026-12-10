export type GalleryPanel = { title: string; description: string; path: string }
export type InteractiveAccordionGalleryProps = { panels?: readonly GalleryPanel[]; label?: string }
export function navigate(event: KeyboardEvent, index: number, count: number, select: (index: number) => void) {
  const delta =
    event.key === "ArrowRight" || event.key === "ArrowDown"
      ? 1
      : event.key === "ArrowLeft" || event.key === "ArrowUp"
        ? -1
        : 0
  const next = event.key === "Home" ? 0 : event.key === "End" ? count - 1 : delta ? (index + delta + count) % count : -1
  if (next < 0) return
  event.preventDefault()
  const list = (event.target as HTMLElement).closest("[data-sd-gallery-list]")
  select(next)
  list?.querySelectorAll<HTMLButtonElement>("[data-sd-gallery-trigger]")[next]?.focus()
}

/**
 * A collapsed frame retains its outgoing plate while it contracts. Compress
 * the plate to the strip's layout box before FLIP inverts the frame, so the
 * first visual frame still presents the original artwork without spilling
 * into adjacent panels. Read layout sizes, not in-flight visual transforms.
 */
export function prepareGalleryExit(list: HTMLElement | null | undefined, previous: number, next: number) {
  const frames = list?.querySelectorAll<HTMLElement>("[data-sd-accordion-gallery-frame]")
  const from = frames?.[previous]
  const to = frames?.[next]
  if (!from || !to || !from.offsetWidth || !from.offsetHeight) return
  from.style.setProperty("--_gallery-exit-width", from.offsetWidth + "px")
  from.style.setProperty("--_gallery-exit-x", String(to.offsetWidth / from.offsetWidth))
  from.style.setProperty("--_gallery-exit-y", String(to.offsetHeight / from.offsetHeight))
}
