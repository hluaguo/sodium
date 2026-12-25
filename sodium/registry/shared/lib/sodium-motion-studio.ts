import { bezierCss, bezierProgress, isBezierCurve, type BezierCurve } from "@/lib/sodium-cubic-bezier"
import { defaultCurve, editorCurve, editorPlot } from "@/lib/sodium-easing-editor"
import { importEasing, motionTiming, type MotionTiming } from "./sodium-motion-editor"
import { frameTime, scenes, speeds, type MotionScene, type MotionSpeed } from "@/lib/sodium-motion-comparison"

export type MotionPreset = { label: string; curve: BezierCurve }
export type MotionDesign = MotionTiming & { reference: BezierCurve }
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

function character([x1, y1, x2, y2]: BezierCurve) {
  if (x1 === y1 && x2 === y2) return "Constant"
  if (y1 < 0) return "Wind up"
  if (y2 > 1) return "Overshoot"
  if (y1 >= x1 && y2 >= x2) return "Decelerate"
  if (y1 <= x1 && y2 <= x2) return "Accelerate"
  return y1 < x1 ? "Ease in-out" : "Ease out-in"
}

export function motionPresets(entries: readonly MotionPreset[] = options) {
  const seen = new Set<string>()
  return entries.flatMap((item) => {
    if (!isBezierCurve(item.curve) || !item.label.trim()) return []
    const curve = editorCurve(item.curve)
    const value = bezierCss(curve)
    if (seen.has(value)) return []
    seen.add(value)
    return [{ curve, value, label: item.label, path: editorPlot(curve).path, character: character(curve) }]
  })
}

export const studioMetrics = [
  { key: "peak", label: "Peak velocity", digits: 2, unit: "/s" },
  { key: "midpoint", label: "Midpoint", digits: 1, unit: "%" },
  { key: "overshoot", label: "Overshoot", digits: 1, unit: "%" },
  { key: "settle", label: "Settle ±1%", digits: 0, unit: "\u00a0ms" },
] as const

export const studioTraces = [
  { key: "velocity", label: "Velocity", unit: "/s" },
  { key: "acceleration", label: "Acceleration", unit: "/s²" },
] as const

export const studioRings = Array.from({ length: 29 }, (_, i) => {
  const angle = (i * Math.PI) / 14
  return `translate(${62 + 7 * i} ${96 + 21 * Math.sin(angle)}) rotate(${48 * Math.cos(angle)})`
})

const resolution = 256

function trajectory(curve: BezierCurve, duration: number) {
  const rate = (resolution * 1000) / duration
  const progress = Array.from({ length: resolution + 1 }, (_, i) => bezierProgress(curve, i / resolution))
  const velocity = progress.map((_, i) => {
    const start = Math.max(0, i - 1)
    const end = Math.min(resolution, i + 1)
    return ((progress[end] - progress[start]) * rate) / (end - start)
  })
  const acceleration = progress.map((_, i) => {
    const center = Math.max(1, Math.min(i, resolution - 1))
    return (progress[center + 1] - 2 * progress[center] + progress[center - 1]) * rate * rate
  })
  return { progress, velocity, acceleration }
}

function plot(current: number[], reference: number[]) {
  const high = Math.max(0, ...current, ...reference)
  const low = Math.min(0, ...current, ...reference)
  const y = (value: number) => (high === low ? 50 : 6 + (88 * (high - value)) / (high - low))
  const path = (values: number[]) => "M" + values.map((value, i) => i + " " + y(value).toFixed(2)).join("L")
  return {
    viewBox: `0 0 ${resolution} 100`,
    current: path(current),
    reference: path(reference),
    zero: y(0),
    at(time: number) {
      const index = frameTime(time) * resolution
      const start = Math.floor(index)
      const value = current[start] + (current[Math.ceil(index)] - current[start]) * (index - start)
      return { y: y(value), value: Math.round(value * 100) / 100 }
    },
  }
}

export function motionProfile({ curve, reference, duration }: MotionDesign) {
  const active = trajectory(curve, duration)
  const pinned = trajectory(reference, duration)
  const { progress } = active
  const last = progress.findLastIndex((value) => Math.abs(value - 1) > 0.01)
  const threshold = progress[last] > 1 ? 1.01 : 0.99
  const crossing = (threshold - progress[last]) / (progress[last + 1] - progress[last])
  return {
    path: editorPlot(curve).path,
    peak: Math.max(...active.velocity),
    midpoint: progress[resolution / 2] * 100,
    overshoot: (Math.max(...progress) - 1) * 100,
    settle: ((last + crossing) * duration) / resolution,
    velocity: plot(active.velocity, pinned.velocity),
    acceleration: plot(active.acceleration, pinned.acceleration),
  }
}

export function progressGap({ curve, reference }: MotionDesign, time: number) {
  const difference = bezierProgress(curve, time) - bezierProgress(reference, time)
  const points = Math.round(difference * 1000) / 10
  return (points > 0 ? "+" : "") + points.toFixed(1) + " pp"
}

export function inspectSpecimen(
  event: Pick<PointerEvent, "clientX" | "clientY" | "pointerType" | "type"> & { currentTarget: HTMLElement },
) {
  const stage = event.currentTarget
  if (
    event.type !== "pointermove" ||
    event.pointerType === "touch" ||
    stage.ownerDocument.defaultView?.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    stage.style.removeProperty("--_pointer-x")
    stage.style.removeProperty("--_pointer-y")
    return
  }
  const box = stage.getBoundingClientRect()
  const axis = (offset: number, size: number) => String(Math.max(-1, Math.min(1, (2 * offset) / Math.max(1, size) - 1)))
  stage.style.setProperty("--_pointer-x", axis(event.clientX - box.left, box.width))
  stage.style.setProperty("--_pointer-y", axis(event.clientY - box.top, box.height))
}

export function motionTokens({ curve, duration }: MotionTiming) {
  return `--sd-ease: ${bezierCss(curve)};\n--sd-duration: ${duration}ms;`
}

export function motionDesign(value: Partial<MotionDesign> = {}): MotionDesign {
  return { ...motionTiming(value), reference: editorCurve(value.reference ?? linear) }
}

export function motionLanes(presets: ReturnType<typeof motionPresets>, design: MotionDesign) {
  const label = (curve: BezierCurve) => presets.find((p) => p.value === bezierCss(curve))?.label ?? "Custom"
  return [
    { id: "current", label: label(design.curve), curve: design.curve },
    { id: "reference", label: "Reference · " + label(design.reference), curve: design.reference },
  ]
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
    ${motionTokens({ curve, duration }).replace("\n", "\n    ")}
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
