export type GalleryPanel = { title: string; description: string; path: string }
export type InteractiveAccordionGalleryProps = { panels?: readonly GalleryPanel[]; label?: string }
export const defaultPanels: readonly GalleryPanel[] = [
  {
    title: "Fold",
    description: "A single plane, folded into a continuous angular form.",
    path: "M20 120 90 35 160 120 90 205ZM90 35v170M20 120h140M90 35l100 55-30 30M90 205l100-55-30-30",
  },
  {
    title: "Orbit",
    description: "Interlocking elliptical paths converge on a shared axis.",
    path: "M20 120a100 42 0 1 0 200 0 100 42 0 1 0-200 0M120 20a42 100 0 1 0 0 200 42 100 0 1 0 0-200M50 50l140 140M190 50 50 190",
  },
  {
    title: "Lattice",
    description: "Repeating cells establish a measured spatial rhythm.",
    path: "M30 30h180v180H30ZM30 75h180M30 120h180M30 165h180M75 30v180M120 30v180M165 30v180M30 30l180 180M210 30 30 210",
  },
  {
    title: "Aperture",
    description: "Nested frames draw the eye towards a single opening.",
    path: "M20 20h200v200H20ZM45 45h150v150H45ZM70 70h100v100H70ZM95 95h50v50H95ZM20 20l75 75M220 20l-75 75M20 220l75-75M220 220l-75-75",
  },
]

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
