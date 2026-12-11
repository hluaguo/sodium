export type FocusGridItem = {
  id: string
  label: string
  metric: string | number
  unit: string
  summary: string
  code: string
}

export const focusFrameSize = 128

export function measureFocusFrame(container: HTMLElement, target: HTMLElement) {
  let x = target.offsetLeft
  let y = target.offsetTop
  let parent = target.offsetParent as HTMLElement | null
  while (parent && parent !== container) {
    x += parent.offsetLeft + parent.clientLeft
    y += parent.offsetTop + parent.clientTop
    parent = parent.offsetParent as HTMLElement | null
  }
  return {
    x,
    y,
    sx: target.offsetWidth / focusFrameSize,
    sy: target.offsetHeight / focusFrameSize,
  }
}
