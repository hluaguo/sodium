export type CardStackItem<Artwork = unknown> = {
  id: string
  title: string
  description: string
  reference?: string
  artwork?: () => Artwork
}

export function cycleIndex(index: number, count: number) {
  return count > 0 ? ((index % count) + count) % count : 0
}

export function relativeDepth(index: number, active: number, count: number) {
  return cycleIndex(index - active, count)
}

/** The fourth card is the last visible layer. Deeper cards wait at its position. */
export function cardDeckTransform(depth: number, drag = 0) {
  const layer = Math.min(depth, 3)
  const shift = layer === 0 ? 32 * Math.tanh(drag / 48) : 0
  const rotation = layer === 0 ? shift / 16 : [0, -1, 1, -0.5][layer]
  return {
    "--deck-x": `${shift}px`,
    "--deck-y": `${-16 * layer}px`,
    "--deck-scale": String(1 - layer * 0.035),
    "--deck-rotate": `${rotation}deg`,
    "--deck-opacity": String(depth < 4 ? 1 : 0),
    "--deck-z": String(depth < 4 ? 4 - depth : 0),
  }
}

export function swipeStep(distance: number, elapsed: number, width: number) {
  const travel = Math.abs(distance)
  const flick = travel >= 24 && travel / Math.max(1, elapsed) >= 0.5
  return travel >= Math.min(64, width / 4) || flick ? -Math.sign(distance) : 0
}
