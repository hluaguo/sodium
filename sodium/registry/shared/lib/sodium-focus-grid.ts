export type FocusGridItem = {
  id: string
  label: string
  metric: string | number
  unit: string
  summary: string
  code: string
}

// The SVG uses this square as its untransformed coordinate space.
export const focusFrameSize = 128

export function measureFocusFrame(container: HTMLElement, target: HTMLElement) {
  const grid = container.getBoundingClientRect()
  const tile = target.getBoundingClientRect()
  return {
    x: tile.left - grid.left - container.clientLeft + container.scrollLeft,
    y: tile.top - grid.top - container.clientTop + container.scrollTop,
    sx: tile.width / focusFrameSize,
    sy: tile.height / focusFrameSize,
  }
}
