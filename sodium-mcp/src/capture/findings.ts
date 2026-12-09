/** Review findings derived from a capture's telemetry, beside the observer's interaction findings. */
import type { Action } from "./actions.ts"

const LAYOUT = new Set(["width", "height", "top", "left", "bottom", "right", "flexBasis", "gap"])
const SPATIAL = new Set(["transform", "scale", "translate", "rotate"])

export function motionFindings(telemetry: Record<string, any>, action: Action, watch: string | null | undefined) {
  const findings: Record<string, unknown>[] = telemetry.interactionFindings ?? []
  delete telemetry.interactionFindings
  if (
    action.kind === "hover" &&
    !watch &&
    (telemetry.maxObservedTravelPx ?? 0) > 1 &&
    !(telemetry.events ?? []).some((event: { type: string }) => event.type === "scroll")
  ) {
    findings.push({ issue: "Hover moved the hit target", distancePx: telemetry.maxObservedTravelPx })
  }
  for (const animation of telemetry.animations ?? []) {
    const properties: string[] = animation.properties
    const layout = properties.filter((p) => LAYOUT.has(p) || p.startsWith("margin") || p.startsWith("padding"))
    const spatial = properties.filter((p) => SPATIAL.has(p))
    if (layout.length) {
      findings.push({
        issue: "Review animated layout properties",
        target: animation.target,
        ms: animation.ms,
        properties: [...new Set(layout)].sort(),
      })
    }
    if (telemetry.reducedMotion && spatial.length) {
      findings.push({
        issue: "Spatial animation observed with reduced motion enabled",
        target: animation.target,
        ms: animation.ms,
        properties: [...new Set(spatial)].sort(),
      })
    }
  }
  return findings
}
