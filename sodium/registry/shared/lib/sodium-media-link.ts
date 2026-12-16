import { observeMotion } from "./sodium-ambient-motion"

export type MediaLinkSource =
  | { kind: "image"; src: string; alt: string }
  | { kind: "video"; src: string; poster?: string; alt: string }

export type MediaLinkProps = {
  title: string
  href: string
  meta?: string
  media: MediaLinkSource
}

type MediaPointer = Pick<PointerEvent, "clientX" | "clientY" | "pointerType"> & { currentTarget: HTMLElement }

export function tiltMedia({ currentTarget: link, clientX, clientY, pointerType }: MediaPointer) {
  if (pointerType === "touch" || link.ownerDocument.defaultView?.matchMedia("(prefers-reduced-motion: reduce)").matches)
    return
  const rect = link.getBoundingClientRect()
  const axis = (distance: number, size: number) => Math.max(-1, Math.min(1, (2 * distance) / Math.max(1, size) - 1))
  link.style.setProperty("--_media-x", String(axis(clientX - rect.left, rect.width)))
  link.style.setProperty("--_media-y", String(axis(clientY - rect.top, rect.height)))
}

export function resetMediaTilt({ currentTarget: link }: MediaPointer) {
  link.style.removeProperty("--_media-x")
  link.style.removeProperty("--_media-y")
}

export function playWhenVisible(video: HTMLVideoElement) {
  const win = video.ownerDocument.defaultView ?? window
  const reduced = win.matchMedia("(prefers-reduced-motion: reduce)")
  let visible = false
  const sync = () => {
    if (visible && !reduced.matches) void video.play().catch(() => {})
    else video.pause()
  }
  const stop = observeMotion(video, (next) => {
    visible = next
    sync()
  })
  reduced.addEventListener("change", sync)
  return () => {
    stop()
    reduced.removeEventListener("change", sync)
    video.pause()
  }
}
