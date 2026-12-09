/** Convert a pointer position to gentle, bounded inspection angles. */
export function inspectionAngles(
  x: number,
  y: number,
  rect: Pick<DOMRect, "left" | "top" | "width" | "height">,
  maxAngle = 16,
) {
  const axis = (v: number, start: number, length: number) =>
    Math.round(Math.max(-1, Math.min(1, ((v - start) / Math.max(1, length)) * 2 - 1)) * maxAngle) || 0
  return { x: -axis(y, rect.top, rect.height) || 0, y: axis(x, rect.left, rect.width) }
}

export function tiltAngleLimit(element: HTMLElement) {
  const value = Number.parseFloat(getComputedStyle(element).getPropertyValue("--sd-tilt-card-max-angle"))
  return Number.isFinite(value) ? Math.max(0, Math.min(value, 35)) : 16
}
