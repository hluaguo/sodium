/** Bound drag displacement to the visual stage. */
export function clampDrag(delta: number, width: number) {
  return Math.max(-width / 2, Math.min(width / 2, delta))
}
