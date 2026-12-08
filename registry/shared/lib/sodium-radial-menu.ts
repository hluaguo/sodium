export type RadialMenuItem = {
  id: string
  label: string
  shortcut?: string
}

/** Screen coordinates, clockwise from the positive x-axis. */
export function radialOffset(index: number, count: number, radiusPx: number, startAngleDeg: number) {
  if (count <= 0) return { x: 0, y: 0 }
  const angle = (startAngleDeg / 180 + (2 * index) / count) * Math.PI
  const round = (value: number) => Math.round(value * 100) / 100 || 0
  return { x: round(radiusPx * Math.cos(angle)), y: round(radiusPx * Math.sin(angle)) }
}

/** Wrap in either direction, with no focus target for an empty ring. */
export function radialNextIndex(current: number, delta: number, count: number) {
  return count > 0 ? (((current + delta) % count) + count) % count : -1
}
