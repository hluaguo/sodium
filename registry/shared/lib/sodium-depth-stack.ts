export type DepthStackMeta = {
  label: string
  value: string
}

export type DepthStackItemBase = {
  id: string
  title: string
  category?: string
  description?: string
  meta?: DepthStackMeta[]
}

export type DepthStackSide = "before" | "active" | "after"

export type DepthStackChangeReason = "previous" | "next" | "select" | "card" | "keyboard"

export type DepthStackCardState = {
  index: number
  active: boolean
  fanned: boolean
  hovered: boolean
  offset: number
  absOffset: number
  side: DepthStackSide
}

export type DepthCardMetrics = {
  offset: number
  absOffset: number
  stackOffset: number
  stackAbs: number
  fanNorm: number
  fanTilt: number
  zIndex: number
  side: DepthStackSide
  hiddenInStack: boolean
}

const MAX_STACK_DEPTH = 3

function normalizeZero(value: number): number {
  return Object.is(value, -0) || value === 0 ? 0 : value
}

function roundMetric(value: number): number {
  return normalizeZero(Math.round(value * 10000) / 10000)
}

/** Clamp a 0-based index into a non-empty list. */
export function clampStackIndex(index: number, count: number): number {
  if (count <= 0) return 0
  return Math.min(Math.max(Math.trunc(index), 0), count - 1)
}

/** Resolve an item id to a 0-based index, falling back to the first item. */
export function resolveStackIndex(items: readonly DepthStackItemBase[], id: string | undefined): number {
  if (!items.length || !id) return 0
  const index = items.findIndex((item) => item.id === id)
  return index >= 0 ? index : 0
}

/** Step forward or backward through the stack, optionally wrapping at the ends. */
export function stepStackIndex(current: number, delta: -1 | 1, count: number, loop: boolean): number {
  if (count <= 0) return 0
  const next = current + delta
  if (loop) return ((next % count) + count) % count
  return clampStackIndex(next, count)
}

/** Compute deterministic 3D stack and fan placement metrics for a card layer. */
export function computeDepthCardMetrics(index: number, activeIndex: number, count: number): DepthCardMetrics {
  const safeCount = Math.max(1, count)
  const offset = index - activeIndex
  const absOffset = Math.abs(offset)
  const stackOffset = Math.max(-MAX_STACK_DEPTH, Math.min(MAX_STACK_DEPTH, offset))
  const stackAbs = Math.abs(stackOffset)
  const halfSpan = (safeCount - 1) / 2
  const centerOffset = index - halfSpan
  const fanNorm = halfSpan > 0 ? roundMetric(centerOffset / Math.max(halfSpan, 2)) : 0
  const fanTilt =
    offset === 0
      ? 0
      : roundMetric(Math.sign(offset) * Math.min(1.6, 0.75 + Math.min(absOffset, 4) * 0.25))
  const zIndex = offset === 0 ? safeCount + 2 : Math.max(1, safeCount - Math.min(absOffset, safeCount - 1))
  const side: DepthStackSide = offset < 0 ? "before" : offset > 0 ? "after" : "active"
  const hiddenInStack = absOffset > MAX_STACK_DEPTH

  return {
    offset,
    absOffset,
    stackOffset,
    stackAbs,
    fanNorm,
    fanTilt,
    zIndex,
    side,
    hiddenInStack,
  }
}

/** Format a zero-padded stack position readout like `"03 / 05"`. */
export function formatStackCounter(index: number, total: number): string {
  if (total <= 0) return "00 / 00"
  const width = Math.max(2, String(total).length)
  const current = String(clampStackIndex(index, total) + 1).padStart(width, "0")
  return `${current} / ${String(total).padStart(width, "0")}`
}

/** Format a zero-padded 1-based layer number like `"01"`. */
export function formatStackIndex(index: number): string {
  return String(Math.max(0, Math.trunc(index)) + 1).padStart(2, "0")
}
