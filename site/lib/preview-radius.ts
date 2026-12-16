export function nestedRadius(outer: number, base: number, distance: number, shortestSide: number) {
  if (distance >= 2 * outer) return Math.min(shortestSide / 2, base)
  const half = outer / 2
  const progress = Math.max(0, (distance - 1.25 * outer) / (0.75 * outer))
  const radius = distance <= half ? outer - distance : half + (base - half) * progress
  return Math.min(shortestSide / 2, radius)
}

const corners = [
  "borderTopLeftRadius",
  "borderTopRightRadius",
  "borderBottomRightRadius",
  "borderBottomLeftRadius",
] as const

function previewSurface(content: HTMLElement) {
  const root = content.firstElementChild
  if (!(root instanceof HTMLElement) || root.nextElementSibling || root.hasAttribute("data-preview-loading")) return
  if (
    root.matches("div:not([data-slot])") &&
    (root.childElementCount === 1 || root.lastElementChild?.hasAttribute("aria-live")) &&
    getComputedStyle(root).borderRadius === "0px"
  ) {
    return root.firstElementChild
  }
  return root
}

export function previewCorners(content: HTMLElement) {
  const stage = content.closest<HTMLElement>(".exhibit-stage, .frame-block, .cat-card-stage")
  if (!stage) return () => {}
  let previous: HTMLElement | undefined
  let cachedOuter: number | undefined
  return (scale = 1) => {
    if (previous) {
      previous.style.removeProperty("border-radius")
      previous.style.removeProperty("--sd-block-top-right-radius")
      previous = undefined
    }
    const child = previewSurface(content)
    if (!(child instanceof HTMLElement) || corners.some((corner) => child.style[corner])) return
    const base = getComputedStyle(child).borderRadius
    if (!/^\d+(\.\d+)?px$/.test(base) || !parseFloat(base)) return

    const parent = stage.getBoundingClientRect()
    const box = child.getBoundingClientRect()
    const shortest = Math.min(box.width, box.height)
    const standalone = parseFloat(base) * scale
    if (standalone >= shortest / 2) return
    cachedOuter ??= parseFloat(getComputedStyle(stage).borderTopLeftRadius)
    const outer = cachedOuter
    const left = box.left - parent.left
    const right = parent.right - box.right
    const top = box.top - parent.top
    const bottom = parent.bottom - box.bottom
    const distances = [
      [left, top],
      [right, top],
      [right, bottom],
      [left, bottom],
    ]
    for (const [i, [x, y]] of distances.entries()) {
      if (x < 0 || y < 0 || Math.abs(x - y) >= 0.05 || x >= 2 * outer) continue
      const radius = nestedRadius(outer, standalone, x, shortest)
      if (Math.abs(radius - standalone) < 0.01) continue
      child.style[corners[i]] = `${radius / scale}px`
      if (i === 1) child.style.setProperty("--sd-block-top-right-radius", child.style.borderTopRightRadius)
      previous = child
    }
  }
}
