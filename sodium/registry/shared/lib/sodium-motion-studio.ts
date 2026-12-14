import { bezierCss, isBezierCurve, parseBezier, type BezierCurve } from "@/lib/sodium-cubic-bezier"
import { defaultCurve, editorCurve, editorPlot } from "@/lib/sodium-easing-editor"
import { frameTime, scenes, speeds, type MotionScene, type MotionSpeed } from "@/lib/sodium-motion-comparison"

export type MotionPreset = { label: string; curve: BezierCurve }
export type MotionDesign = { curve: BezierCurve; reference: BezierCurve; duration: number }
export type MotionSession = MotionDesign & { scene: MotionScene; speed: MotionSpeed; time: number }
export type MotionStudioProps = {
  headingLevel?: 1 | 2 | 3
  title?: string
  presets?: readonly MotionPreset[]
  defaultValue?: Partial<MotionSession>
  onValueChange?: (value: MotionDesign) => void
  shareBase?: string
}
export type CodeFormat = "transition" | "tokens"

const linear: BezierCurve = [0, 0, 1, 1]
const options: MotionPreset[] = [
  { label: "Standard", curve: defaultCurve },
  { label: "Balanced", curve: [0.4, 0, 0.2, 1] },
  { label: "Exit", curve: [0.4, 0, 1, 1] },
  { label: "Anticipate", curve: [0.56, -0.28, 0.28, 1] },
  { label: "Snap", curve: [0.22, 0.08, 0.16, 1.28] },
  { label: "Linear", curve: linear },
]

export function motionPresets(entries: readonly MotionPreset[] = options) {
  const seen = new Set<string>()
  return entries.flatMap((item) => {
    if (!isBezierCurve(item.curve) || !item.label.trim()) return []
    const curve = editorCurve(item.curve)
    const value = bezierCss(curve)
    if (seen.has(value)) return []
    seen.add(value)
    return [{ curve, value, label: item.label, path: editorPlot(curve).path }]
  })
}

export function motionDesign(value: Partial<MotionDesign> = {}): MotionDesign {
  const ms = value.duration
  return {
    curve: editorCurve(value.curve),
    reference: editorCurve(value.reference ?? linear),
    duration: ms !== undefined && Number.isFinite(ms) ? Math.min(2000, Math.max(50, Math.round(ms / 10) * 10)) : 420,
  }
}

export function motionLanes(presets: ReturnType<typeof motionPresets>, design: MotionDesign) {
  const label = (curve: BezierCurve) => presets.find((p) => p.value === bezierCss(curve))?.label ?? "Custom"
  return [
    { id: "current", label: label(design.curve), curve: design.curve },
    { id: "reference", label: "Reference · " + label(design.reference), curve: design.reference },
  ]
}

export function importEasing(css: string) {
  const curve = parseBezier(css)
  if (!curve || Math.min(curve[1], curve[3]) < -0.5 || Math.max(curve[1], curve[3]) > 1.5) return
  return editorCurve(curve)
}

export function motionLink(base: string | undefined, session: MotionSession) {
  if (!base) return
  let url: URL
  try {
    url = new URL(base)
  } catch {
    return
  }
  if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) return
  const design = motionDesign(session)
  url.hash =
    "motion?" +
    new URLSearchParams({
      curve: design.curve.join(","),
      reference: design.reference.join(","),
      duration: String(design.duration),
      time: frameTime(session.time).toFixed(3),
      scene: session.scene,
      speed: session.speed,
    })
  return url.href
}

export function readMotionHash(hash: string): MotionSession | undefined {
  if (!hash.startsWith("#motion?")) return
  const params = new URLSearchParams(hash.slice(8))
  const parse = (key: string) => importEasing(`cubic-bezier(${params.get(key) ?? ""})`)
  const curve = parse("curve")
  const reference = parse("reference")
  if (!curve || !reference) return
  const duration = Number(params.get("duration") ?? 420)
  const scene = scenes.find((s) => s.value === params.get("scene"))?.value ?? "trace"
  const speed = speeds.find((s) => s.value === params.get("speed"))?.value ?? "0.5"
  const time = frameTime(Number(params.get("time") ?? 0.36))
  return { ...motionDesign({ curve, reference, duration }), scene, speed, time }
}

export function motionSource(design: MotionDesign, format: CodeFormat) {
  const { curve, duration } = motionDesign(design)
  const fn = bezierCss(curve)
  if (format === "tokens") {
    return `.motion {
  transition: opacity var(--sd-duration) var(--sd-ease);
}

@media (prefers-reduced-motion: no-preference) {
  .motion {
    --sd-ease: ${fn};
    --sd-duration: ${duration}ms;
    transition-property: transform, opacity;
  }
}`
  }
  return `.motion {
  transition: opacity 150ms ease;
}

@media (prefers-reduced-motion: no-preference) {
  .motion {
    transition: transform ${duration}ms ${fn},
                opacity ${duration}ms ${fn};
  }
}`
}
