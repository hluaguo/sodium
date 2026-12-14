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
