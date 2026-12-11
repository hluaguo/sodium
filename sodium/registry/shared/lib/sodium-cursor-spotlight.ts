export type CursorSpotlightTile = { id: string; title: string; value: string; detail: string; caption?: string }

export function observeSpotlight(root: HTMLElement) {
  let frame = 0
  let pending: { tile: HTMLElement; x: number; y: number } | undefined
  const rects = new Map<HTMLElement, { rect: DOMRect; width: number; height: number }>()
  const invalidate = () => rects.clear()
  const resize = new ResizeObserver(invalidate)
  const observeTiles = () => {
    resize.disconnect()
    resize.observe(root)
    for (const tile of root.querySelectorAll<HTMLElement>("[data-sd-spot-tile]")) resize.observe(tile)
    invalidate()
  }
  observeTiles()
  const mutations = new MutationObserver(observeTiles)
  mutations.observe(root, { childList: true, subtree: true })
  const paint = () => {
    frame = 0
    if (!pending || root.ownerDocument.hidden || !pending.tile.isConnected) return
    const { tile, x, y } = pending
    let cached = rects.get(tile)
    if (!cached) {
      cached = { rect: tile.getBoundingClientRect(), width: tile.offsetWidth, height: tile.offsetHeight }
      rects.set(tile, cached)
    }
    const { rect, width, height } = cached
    tile.style.setProperty("--sd-spot-x", `${((x - rect.left) / Math.max(rect.width, 1)) * width}px`)
    tile.style.setProperty("--sd-spot-y", `${((y - rect.top) / Math.max(rect.height, 1)) * height}px`)
  }
  const move = (event: PointerEvent) => {
    if (event.pointerType === "touch" || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const tile = (event.target as HTMLElement).closest<HTMLElement>("[data-sd-spot-tile]")
    if (!tile || !root.contains(tile)) return
    pending = { tile, x: event.clientX, y: event.clientY }
    if (!frame) frame = requestAnimationFrame(paint)
  }
  root.addEventListener("pointermove", move)
  root.ownerDocument.addEventListener("scroll", invalidate, true)
  window.addEventListener("resize", invalidate)
  return () => {
    cancelAnimationFrame(frame)
    mutations.disconnect()
    resize.disconnect()
    root.removeEventListener("pointermove", move)
    root.ownerDocument.removeEventListener("scroll", invalidate, true)
    window.removeEventListener("resize", invalidate)
  }
}
