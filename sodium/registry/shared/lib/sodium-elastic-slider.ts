export function elasticDrag(control: HTMLElement, event: PointerEvent) {
  const track = control.querySelector<HTMLElement>('[data-slot="slider-track"]')
  if (!track) return { shift: 0, scale: 1 }
  const { left, right, width } = track.getBoundingClientRect()
  const outside = event.clientX < left ? event.clientX - left : Math.max(0, event.clientX - right)
  const token = Number.parseFloat(getComputedStyle(control).getPropertyValue("--sd-elastic-stretch-limit"))
  const limit = Math.min(width / 4, Math.max(0, Number.isFinite(token) ? token : 36))
  const shift = Math.max(-limit, Math.min(limit, outside * 0.24))
  return { shift, scale: width > 0 ? 1 + Math.abs(shift) / width : 1 }
}
