export type CursorSpotlightTile = { id: string; title: string; value: string; detail: string; caption?: string }

export function trackSpotlight(tile: HTMLElement, x: number, y: number) {
  const rect = tile.getBoundingClientRect()
  tile.style.setProperty("--sd-spot-x", `${((x - rect.left) / Math.max(rect.width, 1)) * tile.offsetWidth}px`)
  tile.style.setProperty("--sd-spot-y", `${((y - rect.top) / Math.max(rect.height, 1)) * tile.offsetHeight}px`)
}
