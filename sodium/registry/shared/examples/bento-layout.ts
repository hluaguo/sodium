import { observeBentoLayout } from "@/lib/sodium-bento-layout"

export function attachGrid(grid: HTMLElement) {
  const tiles = Array.from(grid.children, (tile) => {
    tile.setAttribute("data-bento-id", tile.id)
    return { id: tile.id }
  })
  return observeBentoLayout(grid, tiles, 3, true)
}
