import { observeMotion } from "./sodium-ambient-motion"

export function observeMarquee(root: HTMLElement) {
  const track = root.querySelector<HTMLElement>("[data-sd-marquee-track]")
  if (!track) return
  const reduced = root.ownerDocument.defaultView!.matchMedia("(prefers-reduced-motion: reduce)")
  let loop: Animation | undefined
  const sync = () => {
    const animation = track
      .getAnimations()
      .find((a) => a instanceof CSSAnimation && a.animationName === "sd-marquee-loop")
    if (!animation || reduced.matches) {
      loop = undefined
      return
    }
    if (animation !== loop) {
      loop = animation
      const duration = Number(animation.effect?.getTiming().duration)
      if (duration > 0) animation.currentTime = duration * 10000 + (Number(animation.currentTime ?? 0) % duration)
    }
    const rate = root.dataset.speed === "slow" ? 14 / 24 : root.dataset.speed === "fast" ? 14 / 8 : 1
    animation.updatePlaybackRate(root.dataset.direction === "reverse" ? -rate : rate)
  }
  const stop = observeMotion(root)
  const changes = new MutationObserver(sync)
  changes.observe(root, { attributes: true, attributeFilter: ["data-direction", "data-speed"] })
  reduced.addEventListener("change", sync)
  sync()
  return () => {
    stop()
    changes.disconnect()
    reduced.removeEventListener("change", sync)
  }
}
