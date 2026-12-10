export type CursorSpotlightTile = { id: string; title: string; value: string; detail: string; caption?: string }

// Keep the current tile through the grid gutters; only another tile or leaving
// the grid should change which sheen is visible.
export function trackSpotlight(grid: HTMLElement, target: EventTarget | null, x: number, y: number) {
  const previous = grid.querySelector<HTMLElement>("[data-sd-spot-hovered]")
  const hit = target instanceof Element ? target.closest<HTMLElement>("[data-sd-spot-tile]") : null
  const tile = hit ?? previous
  if (!tile) return
  if (previous !== tile) {
    previous?.removeAttribute("data-sd-spot-hovered")
    tile.setAttribute("data-sd-spot-hovered", "")
  }
  const rect = tile.getBoundingClientRect()
  tile.style.setProperty("--sd-spot-x", `${((x - rect.left) / Math.max(rect.width, 1)) * tile.offsetWidth}px`)
  tile.style.setProperty("--sd-spot-y", `${((y - rect.top) / Math.max(rect.height, 1)) * tile.offsetHeight}px`)
}

export function clearSpotlight(grid: HTMLElement) {
  grid.querySelector("[data-sd-spot-hovered]")?.removeAttribute("data-sd-spot-hovered")
}
