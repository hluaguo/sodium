import { plotSeries, type SeriesValue } from "@/lib/sodium-plot-series"

export type BrushRange = [start: number, end: number]
export type BrushPoint = { label: string; value: SeriesValue }
export type ChartBrushProps = {
  label: string
  points: readonly BrushPoint[]
  value?: readonly [number, number]
  defaultValue?: readonly [number, number]
  onValueChange?: (range: BrushRange) => void
  onValueCommit?: (range: BrushRange) => void
  minPoints?: number
  disabled?: boolean
  showLabels?: boolean
}

export function brushLayout(points: readonly BrushPoint[], minPoints = 2) {
  const plot = plotSeries(points.map((point) => point.value))
  const max = Math.max(0, points.length - 1)
  const gap = Math.min(max, Number.isFinite(minPoints) ? Math.max(1, Math.ceil(minPoints) - 1) : 1)
  const format = (index: number) => points[index]?.label ?? ""
  const clamp = (i: number, fallback: number) =>
    Number.isFinite(i) ? Math.min(max, Math.max(0, Math.round(i))) : fallback
  const normalize = (range?: readonly number[]): BrushRange => {
    if (!range) return [0, max]
    const a = clamp(range[0], 0)
    const b = clamp(range[1], max)
    const start = Math.min(a, b, max - gap)
    return [start, Math.max(a, b, start + gap)]
  }
  return { plot, max, gap, format, normalize }
}

type BrushStart = {
  pointerId: number
  currentTarget: HTMLElement
  button: number
  isPrimary: boolean
  clientX: number
  preventDefault: () => void
}

export function panBrush(
  event: BrushStart,
  range: BrushRange,
  max: number,
  change: (value: BrushRange) => void,
  commit?: (value: BrushRange) => void,
) {
  if (event.button !== 0 || !event.isPrimary) return
  const element = event.currentTarget
  const width = element.parentElement?.getBoundingClientRect().width
  const [from, to] = range
  if (!width || to - from >= max) return
  event.preventDefault()
  const { clientX, pointerId } = event
  let shift = 0
  const shifted = (): BrushRange => [from + shift, to + shift]
  const move = (e: PointerEvent) => {
    if (e.pointerId !== pointerId) return
    const steps = Math.round(((e.clientX - clientX) / width) * max)
    const next = Math.min(max - to, Math.max(-from, steps))
    if (shift === next) return
    shift = next
    change(shifted())
  }
  const finish = (e: PointerEvent) => {
    if (e.pointerId !== pointerId) return
    element.removeEventListener("pointermove", move)
    element.removeEventListener("pointerup", finish)
    element.removeEventListener("lostpointercapture", finish)
    element.removeAttribute("data-dragging")
    if (e.type === "pointerup") {
      move(e)
      if (shift) commit?.(shifted())
    } else if (shift) change([from, to])
  }
  element.setPointerCapture(pointerId)
  element.setAttribute("data-dragging", "")
  element.addEventListener("pointermove", move)
  element.addEventListener("pointerup", finish)
  element.addEventListener("lostpointercapture", finish)
}
