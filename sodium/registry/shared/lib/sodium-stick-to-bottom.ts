export function stickToBottom(
  viewport: HTMLElement,
  content: HTMLElement,
  onPinnedChange: (pinned: boolean) => void,
  threshold = 48,
) {
  let pinned = true
  let following = false
  let top = 0
  const distance = () => viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight
  const set = (next: boolean) => {
    if (next === pinned) return
    pinned = next
    onPinnedChange(next)
  }
  const onScroll = () => {
    const movedUp = viewport.scrollTop < top
    top = viewport.scrollTop
    if (following) {
      if (distance() <= 1) following = false
      return
    }
    if (pinned && !movedUp) return
    set(distance() <= threshold)
  }
  const interrupt = () => {
    following = false
  }
  const resize = new ResizeObserver(() => {
    if (pinned) viewport.scrollTop = viewport.scrollHeight
  })
  viewport.addEventListener("scroll", onScroll, { passive: true })
  viewport.addEventListener("wheel", interrupt, { passive: true })
  viewport.addEventListener("touchstart", interrupt, { passive: true })
  viewport.addEventListener("keydown", interrupt)
  resize.observe(content)
  resize.observe(viewport)
  viewport.scrollTop = viewport.scrollHeight
  return {
    scrollToBottom(smooth = true) {
      following = true
      set(true)
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches
      viewport.scrollTo({ top: viewport.scrollHeight, behavior: smooth && !reduce ? "smooth" : "auto" })
    },
    destroy() {
      resize.disconnect()
      viewport.removeEventListener("scroll", onScroll)
      viewport.removeEventListener("wheel", interrupt)
      viewport.removeEventListener("touchstart", interrupt)
      viewport.removeEventListener("keydown", interrupt)
    },
  }
}
