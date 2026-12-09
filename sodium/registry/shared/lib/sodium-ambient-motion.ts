/** Keep decorative animation suspended unless the stage is visible and its tab is active. */
export function observeMotion(el: HTMLElement, change?: (visible: boolean) => void) {
  let intersecting = false
  const doc = el.ownerDocument
  const update = () => {
    const visible = intersecting && !doc.hidden
    el.toggleAttribute("data-offscreen", !visible)
    change?.(visible)
  }
  const observer = new IntersectionObserver(([entry]) => {
    intersecting = entry.isIntersecting
    update()
  })
  observer.observe(el)
  doc.addEventListener("visibilitychange", update)
  update()
  return () => {
    observer.disconnect()
    doc.removeEventListener("visibilitychange", update)
  }
}
