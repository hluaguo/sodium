import { parseBezier, type BezierCurve } from "./sodium-cubic-bezier"
import { editorCurve } from "./sodium-easing-editor"

export type MotionTiming = { curve: BezierCurve; duration: number }
export type MotionEditorProps = {
  label?: string
  value?: MotionTiming
  defaultValue?: Partial<MotionTiming>
  time?: number
  onValueChange?: (value: MotionTiming) => void
}

export function motionTiming(value: Partial<MotionTiming> = {}): MotionTiming {
  const ms = value.duration
  return {
    curve: editorCurve(value.curve),
    duration: ms !== undefined && Number.isFinite(ms) ? Math.min(2000, Math.max(50, Math.round(ms / 10) * 10)) : 420,
  }
}

export function importEasing(css: string) {
  const curve = parseBezier(css)
  if (!curve || Math.min(curve[1], curve[3]) < -0.5 || Math.max(curve[1], curve[3]) > 1.5) return
  return editorCurve(curve)
}
