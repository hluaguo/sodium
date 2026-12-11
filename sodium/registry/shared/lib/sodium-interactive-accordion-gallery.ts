import { afterCommit } from "./sodium-flip"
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

export function prepareGalleryExit(list: HTMLElement | null | undefined, previous: number) {
  const plates = list?.querySelectorAll<HTMLElement>("[data-sd-accordion-gallery-frame]")
  const from = plates?.[previous]
  if (!from || !from.offsetWidth) return
  from.style.setProperty("--_gallery-exit-width", from.offsetWidth + "px")
}

const pending = new WeakMap<HTMLElement, () => void>()
const motions = new WeakMap<HTMLElement, Animation>()

export function flipGallery(list: HTMLElement | null | undefined, mutate: () => void) {
  if (!list) return mutate()
  pending.get(list)?.()
  const parts = () => [...list.querySelectorAll<HTMLElement>("[data-sd-gallery-motion]")]
  const reduced = list.ownerDocument.defaultView!.matchMedia("(prefers-reduced-motion: reduce)")
  const cancel = (el: HTMLElement) => {
    motions.get(el)?.cancel()
    const content = el.querySelector<HTMLElement>("[data-sd-gallery-content]")
    if (content) motions.get(content)?.cancel()
  }
  if (reduced.matches) {
    parts().forEach(cancel)
    return mutate()
  }
  const first = new Map(parts().map((el) => [el.dataset.sdGalleryMotion, el.getBoundingClientRect()]))
  let stop = () => {}
  const clean = () => {
    stop()
    pending.delete(list)
  }
  const play = () => {
    clean()
    const elements = parts()
    elements.forEach(cancel)
    if (reduced.matches) return
    const after = elements.map((el) => ({
      el,
      before: first.get(el.dataset.sdGalleryMotion),
      last: el.getBoundingClientRect(),
      content: el.querySelector<HTMLElement>("[data-sd-gallery-content]"),
    }))
    const listRect = list.getBoundingClientRect()
    const px = list.offsetWidth / Math.max(1, listRect.width)
    const py = list.offsetHeight / Math.max(1, listRect.height)
    const style = getComputedStyle(list)
    const token = style.getPropertyValue("--sd-duration-slow").trim()
    const duration = parseFloat(token) * (token.endsWith("ms") ? 1 : 1000) || 300
    const easing = style.getPropertyValue("--sd-ease").trim() || "ease-out"
    const animate = (el: HTMLElement, frames: Keyframe[]) => {
      const animation = el.animate(frames, { duration, easing })
      motions.set(el, animation)
      const cancelOnReduce = () => {
        if (reduced.matches) animation.cancel()
      }
      reduced.addEventListener("change", cancelOnReduce)
      const done = () => {
        reduced.removeEventListener("change", cancelOnReduce)
        if (motions.get(el) === animation) motions.delete(el)
      }
      void animation.finished.then(done, done)
    }
    for (const { el, before, last, content } of after) {
      if (!before || !last.width || !last.height || !before.width || !before.height) continue
      const x = (before.left - last.left) * px,
        y = (before.top - last.top) * py
      const sx = content ? before.width / last.width : 1
      const sy = content ? before.height / last.height : 1
      if (Math.abs(x) < 0.5 && Math.abs(y) < 0.5 && Math.abs(sx - 1) < 0.01 && Math.abs(sy - 1) < 0.01) continue
      animate(el, [
        { transform: `translate3d(${x}px, ${y}px, 0) scale(${sx}, ${sy})` },
        { transform: "translate3d(0, 0, 0) scale(1, 1)" },
      ])
      if (content) {
        animate(
          content,
          Array.from({ length: 33 }, (_, i) => {
            const t = i / 32
            return { offset: t, transform: `scale(${1 / (sx + (1 - sx) * t)}, ${1 / (sy + (1 - sy) * t)})` }
          }),
        )
      }
    }
  }
  stop = afterCommit(list, { subtree: true, attributes: true, attributeFilter: ["data-active"] }, play)
  pending.set(list, clean)
  mutate()
}
