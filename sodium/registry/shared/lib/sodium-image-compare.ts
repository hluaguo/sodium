export function comparisonValue(value: number) {
  return Number.isFinite(value) ? Math.round(Math.max(0, Math.min(100, value))) : 50
}

export function comparisonAt(stage: HTMLElement, event: PointerEvent) {
  const rect = stage.getBoundingClientRect()
  return comparisonValue(
    stage.dataset.orientation === "vertical"
      ? ((rect.bottom - event.clientY) / rect.height) * 100
      : ((event.clientX - rect.left) / rect.width) * 100,
  )
}

export function cancelComparisonHint(stage: HTMLElement) {
  stage.setAttribute("data-hint-done", "")
  stage.removeAttribute("data-hint-active")
}

/** Cache caption extents on resize; value updates never measure layout. The hint is
 * artwork-only, so it never sends unsolicited value changes to a controlled slider. */
export function observeComparison(stage: HTMLElement) {
  const before = stage.querySelector<HTMLElement>('[data-side="before"]')
  const after = stage.querySelector<HTMLElement>('[data-side="after"]')
  const doc = stage.ownerDocument
  const root = stage.parentElement!
  let extent = 0
  let beforeSize = 0
  let afterSize = 0
  const value = () => Number(stage.style.getPropertyValue("--_compare"))
  let previous = value()
  const captions = () => {
    const next = value()
    if (next !== previous) {
      const revealingBefore = next > previous
      before?.toggleAttribute("data-emphasis", revealingBefore)
      before?.toggleAttribute("data-dimmed", !revealingBefore)
      after?.toggleAttribute("data-emphasis", !revealingBefore)
      after?.toggleAttribute("data-dimmed", revealingBefore)
      previous = next
    }
    before?.toggleAttribute("data-hidden", (value() / 100) * extent < beforeSize + 16)
    after?.toggleAttribute("data-hidden", ((100 - value()) / 100) * extent < afterSize + 16)
  }
  const measure = () => {
    const vertical = stage.dataset.orientation === "vertical"
    extent = vertical ? stage.clientHeight : stage.clientWidth
    beforeSize = (vertical ? before?.offsetHeight : before?.offsetWidth) ?? 0
    afterSize = (vertical ? after?.offsetHeight : after?.offsetWidth) ?? 0
    captions()
  }
  const resize = new ResizeObserver(measure)
  resize.observe(stage)
  if (before) resize.observe(before)
  if (after) resize.observe(after)
  const mutation = new MutationObserver((records) => {
    if (records.some((record) => record.attributeName === "data-orientation")) measure()
    else captions()
    if (value() !== 50) cancelComparisonHint(stage)
  })
  mutation.observe(stage, { attributes: true, attributeFilter: ["style", "data-orientation"] })
  measure()

  const reducedMotion = doc.defaultView!.matchMedia("(prefers-reduced-motion: reduce)")
  let visible = false
  const visibility = () => {
    const active = visible && !doc.hidden
    stage.toggleAttribute("data-hint-paused", !active)
    if (
      active &&
      stage.hasAttribute("data-hint") &&
      !stage.hasAttribute("data-hint-done") &&
      !reducedMotion.matches &&
      value() === 50
    ) {
      stage.setAttribute("data-hint-active", "")
      stage.setAttribute("data-hint-done", "")
    }
  }
  const intersection = new IntersectionObserver(
    ([entry]) => {
      visible = entry.intersectionRatio >= 0.6
      visibility()
    },
    { threshold: 0.6 },
  )
  intersection.observe(root)
  const cancel = () => cancelComparisonHint(stage)
  const reduced = () => {
    if (reducedMotion.matches) cancel()
  }
  let press: { id: number; x: number; y: number } | undefined
  let dragged = false
  const startPress = (event: PointerEvent) => {
    if (!event.isPrimary || event.button !== 0) return
    press = { id: event.pointerId, x: event.clientX, y: event.clientY }
    dragged = false
    stage.removeAttribute("data-following")
  }
  const trackPress = (event: PointerEvent) => {
    if (press?.id === event.pointerId && Math.hypot(event.clientX - press.x, event.clientY - press.y) >= 2) {
      dragged = true
    }
  }
  const stopFollowing = (event: PointerEvent) => {
    if (press?.id !== event.pointerId) return
    press = undefined
    stage.removeAttribute("data-following")
  }
  const suppressDragClick = (event: MouseEvent) => {
    if (!dragged || event.detail === 0) return
    dragged = false
    event.preventDefault()
    event.stopImmediatePropagation()
  }
  const animationEnd = (event: AnimationEvent) => {
    if (event.animationName === "sd-image-compare-hint-clip") cancel()
  }
  root.addEventListener("pointerdown", cancel, true)
  root.addEventListener("keydown", cancel, true)
  root.addEventListener("focusin", cancel, true)
  stage.addEventListener("pointerdown", startPress, true)
  doc.addEventListener("pointermove", trackPress, true)
  stage.addEventListener("click", suppressDragClick, true)
  doc.addEventListener("pointerup", stopFollowing)
  doc.addEventListener("pointercancel", stopFollowing)
  doc.addEventListener("visibilitychange", visibility)
  stage.addEventListener("animationend", animationEnd)
  reducedMotion.addEventListener("change", reduced)
  return () => {
    resize.disconnect()
    mutation.disconnect()
    intersection.disconnect()
    root.removeEventListener("pointerdown", cancel, true)
    root.removeEventListener("keydown", cancel, true)
    root.removeEventListener("focusin", cancel, true)
    stage.removeEventListener("pointerdown", startPress, true)
    doc.removeEventListener("pointermove", trackPress, true)
    stage.removeEventListener("click", suppressDragClick, true)
    doc.removeEventListener("pointerup", stopFollowing)
    doc.removeEventListener("pointercancel", stopFollowing)
    doc.removeEventListener("visibilitychange", visibility)
    stage.removeEventListener("animationend", animationEnd)
    reducedMotion.removeEventListener("change", reduced)
  }
}
