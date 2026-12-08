/** Distort only the rail artwork; the actual range and pointer geometry stay fixed. */
export function elasticDrag(control: HTMLElement, event: PointerEvent) {
  const track = control.querySelector<HTMLElement>('[data-slot="slider-track"]')
  if (!track) return 0
  const { left, right } = track.getBoundingClientRect()
  const outside = event.clientX < left ? event.clientX - left : Math.max(0, event.clientX - right)
  return Math.max(-8, Math.min(8, outside * 0.18))
}
