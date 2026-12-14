import { observeMotion } from "@/lib/sodium-ambient-motion"

export function animateWhenVisible(tile: HTMLElement, animation: Animation) {
  return observeMotion(tile, (visible) => {
    if (visible) animation.play()
    else animation.pause()
  })
}
