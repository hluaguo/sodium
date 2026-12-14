import { bezierProgress, bezierCss, isBezierCurve, type BezierCurve } from "@/lib/sodium-cubic-bezier"
import { observeMotion } from "@/lib/sodium-ambient-motion"

export type MotionTrack = {
  id: string
  label: string
  curve: BezierCurve
}

export type MotionScene = "trace" | "switch" | "fan"
export type MotionSpeed = "1" | "0.5" | "0.25"

export type MotionComparisonProps = {
  tracks: readonly MotionTrack[]
  label?: string
  duration?: number
  defaultScene?: MotionScene
  defaultSpeed?: MotionSpeed
  defaultTime?: number
  onTimeChange?: (time: number) => void
  onSceneChange?: (scene: MotionScene) => void
  onSpeedChange?: (speed: MotionSpeed) => void
}

export const scenes = [
  { value: "trace", label: "Trace" },
  { value: "switch", label: "Switch" },
  { value: "fan", label: "Fan" },
] as const

export const speeds = [
  { value: "1", label: "1×" },
  { value: "0.5", label: "½×" },
  { value: "0.25", label: "¼×" },
] as const

export function comparisonTracks(tracks: readonly MotionTrack[]) {
  return tracks
    .filter((track) => isBezierCurve(track.curve))
    .map((track) => ({
      ...track,
      easing: bezierCss(track.curve),
      samples: Array.from({ length: 13 }, (_, i) => bezierProgress(track.curve, i / 12)),
    }))
}

export function frameTime(value?: number) {
  return value !== undefined && Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0.36
}

export function comparisonDuration(value?: number) {
  return value !== undefined && Number.isFinite(value) ? Math.max(1, Math.round(value)) : 420
}

export function comparisonFrames(
  element: HTMLElement | null,
  start: number,
  runtime: number,
  report: (time: number) => void,
) {
  if (!element?.isConnected) return
  const view = element.ownerDocument.defaultView!
  const motion = view.matchMedia("(prefers-reduced-motion: reduce)")
  const layers = element
    .getAnimations({ subtree: true })
    .filter((a) => "animationName" in a && String(a.animationName).startsWith("sd-compare-"))
  const duration = motion.matches ? 150 : runtime
  const [clock] = layers
  const span = Number(clock?.effect?.getTiming().duration)
  if (!span) {
    if (runtime) report(1)
    return
  }
  for (const layer of layers) {
    layer.pause()
    layer.currentTime = span * start
    if (runtime) layer.playbackRate = span / duration
  }
  if (!runtime) return
  let frame = 0
  const draw = () => {
    const time = clock.playState === "finished" ? 1 : Math.min(1, Number(clock.currentTime) / span)
    report(time)
    if (time < 1) frame = view.requestAnimationFrame(draw)
  }
  const interrupt = () => report(1)
  motion.addEventListener("change", interrupt)
  const disconnect = observeMotion(element, (visible) => {
    view.cancelAnimationFrame(frame)
    for (const layer of layers) {
      if (visible) layer.play()
      else layer.pause()
    }
    if (visible) frame = view.requestAnimationFrame(draw)
  })
  return () => {
    disconnect()
    motion.removeEventListener("change", interrupt)
    view.cancelAnimationFrame(frame)
    for (const layer of layers) layer.pause()
  }
}
