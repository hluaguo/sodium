import { bezierProgress, type BezierCurve } from "@/lib/sodium-cubic-bezier"

export type EasingEditorProps = {
  label: string
  value?: BezierCurve
  defaultValue?: BezierCurve
  onValueChange?: (value: BezierCurve) => void
  onValueCommit?: (value: BezierCurve) => void
  disabled?: boolean
  time?: number
  showValue?: boolean
}

export const defaultCurve: BezierCurve = [0.32, 0.72, 0, 1]
export const coordinates = ["X1", "Y1", "X2", "Y2"] as const

export function editorCurve(value: BezierCurve = defaultCurve): BezierCurve {
  const limit = (i: number) => {
    const extra = i % 2 ? 0.5 : 0
    const n = Number.isFinite(value[i]) ? value[i] : defaultCurve[i]
    return Math.round(Math.max(-extra, Math.min(1 + extra, n)) * 100) / 100
  }
  return [limit(0), limit(1), limit(2), limit(3)]
}

export function changeCoordinate(curve: BezierCurve, index: number, n: number) {
  const next: [number, number, number, number] = [...curve]
  next[index] = n
  return editorCurve(next)
}

export function editorPlot(curve: BezierCurve) {
  const [x1, y1, x2, y2] = curve
  const first = `${100 * x1} ${100 - 100 * y1}`
  const second = `${100 * x2} ${100 - 100 * y2}`
  return {
    path: `M0 100 C${first} ${second} 100 0`,
    handles: `M0 100 L${first} M100 0 L${second}`,
  }
}

export function editorPoint(x: number, y: number) {
  return { left: 100 * x + "%", top: 75 - 50 * y + "%" }
}

export function editorMarker(curve: BezierCurve, time: number) {
  const x = Math.min(1, Math.max(0, time))
  return editorPoint(x, bezierProgress(curve, x))
}

type DragStart = {
  pointerId: number
  currentTarget: HTMLElement
  button: number
  isPrimary: boolean
  clientX: number
  clientY: number
  preventDefault: () => void
}

export function dragHandle(
  event: DragStart,
  index: 0 | 2,
  curve: BezierCurve,
  change: (next: BezierCurve) => void,
  commit?: (next: BezierCurve) => void,
) {
  if (!event.isPrimary || event.button !== 0) return
  const { currentTarget: handle, pointerId, clientX, clientY } = event
  const box = handle.parentElement?.getBoundingClientRect()
  if (!box?.width || !box.height) return
  event.preventDefault()
  let previous = curve
  const move = (e: PointerEvent) => {
    if (e.pointerId !== pointerId) return
    const x = curve[index] + (e.clientX - clientX) / box.width
    const y = curve[index + 1] - (2 * (e.clientY - clientY)) / box.height
    const next = changeCoordinate(changeCoordinate(curve, index, x), index + 1, y)
    if (next[index] === previous[index] && next[index + 1] === previous[index + 1]) return
    previous = next
    change(next)
  }
  const events = new AbortController()
  const finish = (e: PointerEvent) => {
    if (e.pointerId !== pointerId) return
    events.abort()
    handle.removeAttribute("data-dragging")
    if (e.type === "pointerup") {
      move(e)
      if (previous !== curve) commit?.(previous)
    } else if (previous !== curve) change(curve)
  }
  handle.setPointerCapture(pointerId)
  handle.setAttribute("data-dragging", "")
  handle.addEventListener("pointermove", move, { signal: events.signal })
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const)
    handle.addEventListener(type, finish, { signal: events.signal })
}
