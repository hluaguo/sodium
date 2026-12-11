import { observeMotion } from "./sodium-ambient-motion"

export type WorkGridMedia =
  | { kind: "image"; src: string; alt: string }
  | { kind: "video"; src: string; poster?: string; alt: string }
export type WorkGridProject = {
  id: string
  title: string
  /** Short context after the title, like "Shipped 2025". */
  meta?: string
  href: string
  tags?: string[]
  media: WorkGridMedia
}

export const ALL_WORK = "all"

/** Unique tags in first-seen order. */
export const workTags = (projects: readonly WorkGridProject[]) => [
  ...new Set(projects.flatMap((project) => project.tags ?? [])),
]

export const visibleWork = (projects: readonly WorkGridProject[], tag: string) =>
  tag === ALL_WORK ? [...projects] : projects.filter((project) => project.tags?.includes(tag))

/**
 * Play the grid's videos only while it is on screen in a visible tab, and never
 * when the reader prefers reduced motion. Returns a function that stops.
 */
export function playWhenVisible(root: HTMLElement) {
  const win = root.ownerDocument.defaultView ?? window
  const reduced = win.matchMedia("(prefers-reduced-motion: reduce)")
  let visible = false
  const sync = () => {
    for (const video of root.querySelectorAll<HTMLVideoElement>("video[data-sd-work-video]")) {
      if (visible && !reduced.matches) void video.play().catch(() => {})
      else video.pause()
    }
  }
  const stop = observeMotion(root, (next) => {
    visible = next
    sync()
  })
  const mutations = new MutationObserver(sync)
  mutations.observe(root, { childList: true, subtree: true })
  reduced.addEventListener("change", sync)
  return () => {
    stop()
    mutations.disconnect()
    reduced.removeEventListener("change", sync)
  }
}
