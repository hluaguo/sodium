import type { WaterfallDataItem } from "@ui-sdk/core/waterfall"

export type TraceSpan = Omit<WaterfallDataItem, "children"> & {
  children?: TraceSpan[]
  detail?: string
  metadata?: [string, string][]
  /** ID of the agent lane. Child spans inherit this from their parent. */
  lane?: string
  /** Distinguishes actual work from orchestration intervals. */
  kind?: "work" | "fork" | "wait" | "join"
}

export type TraceLane = {
  id: string
  label: string
  context?: string
  cost?: string
}

export type ExecutionRun = {
  id: string
  title: string
  spans: TraceSpan[]
  context?: string
  reviewSpan?: string
  defaultExpanded?: string[]
  /** Provide lanes to show spans on a shared parallel-agent timeline. */
  lanes?: readonly TraceLane[]
}

export const runStatuses = {
  idle: { status: "idle", label: "Ready" },
  waiting: { status: "warning", label: "Awaiting approval" },
  complete: { status: "success", label: "Complete" },
  failed: { status: "error", label: "Rejected" },
} as const

function spanTiming(span: TraceSpan) {
  const start = Number.isFinite(span.start) ? span.start : 0
  const duration = Number.isFinite(span.duration) ? Math.max(0, span.duration) : 0
  return { start, duration }
}

export function summarizeTrace(spans: readonly TraceSpan[]) {
  const rows: TraceSpan[] = []
  let start = Infinity
  let end = -Infinity
  function visit(span: TraceSpan) {
    rows.push(span)
    const timing = spanTiming(span)
    start = Math.min(start, timing.start)
    end = Math.max(end, timing.start + timing.duration)
    span.children?.forEach(visit)
  }
  spans.forEach(visit)
  return { rows, elapsed: rows.length ? end - start : 0 }
}

export type TraceLaneSpan = {
  span: TraceSpan
  kind: NonNullable<TraceSpan["kind"]>
  start: number
  duration: number
  /** Actual interval as a fraction of the shared timeline. */
  offset: number
  size: number
  /** A separate minimum-width hit target, without changing the drawn interval. */
  hitOffset: number
  hitSize: number
}

export type TraceLaneLayout = TraceLane & { tracks: TraceLaneSpan[][] }

export const tracePhaseLabels = {
  work: "Work",
  fork: "Fork",
  wait: "Wait",
  join: "Join",
} as const

/** Keep lane work on one shared elapsed-time axis. Overlapping spans (including
 * their enlarged hit targets) occupy separate tracks within the same lane. */
export function layoutTraceLanes(spans: readonly TraceSpan[], lanes: readonly TraceLane[]) {
  const groups = new Map<string, { lane: TraceLane; spans: TraceSpan[] }>()
  for (const lane of lanes) {
    if (!groups.has(lane.id)) groups.set(lane.id, { lane, spans: [] })
  }

  let fallback = "unassigned"
  while (groups.has(fallback)) fallback += "-"
  let earliest = Infinity
  let latest = -Infinity
  function visit(span: TraceSpan, inherited?: string) {
    const laneId = span.lane ?? inherited
    const key = laneId !== undefined && groups.has(laneId) ? laneId : fallback
    if (!groups.has(key)) groups.set(key, { lane: { id: key, label: "Unassigned" }, spans: [] })
    groups.get(key)!.spans.push(span)
    const timing = spanTiming(span)
    earliest = Math.min(earliest, timing.start)
    latest = Math.max(latest, timing.start + timing.duration)
    span.children?.forEach((child) => visit(child, laneId))
  }
  spans.forEach((span) => visit(span))

  const start = Number.isFinite(earliest) ? earliest : 0
  const elapsed = Number.isFinite(latest) ? Math.max(0, latest - start) : 0
  const extent = elapsed || 1
  const layout: TraceLaneLayout[] = []
  for (const { lane, spans } of groups.values()) {
    const placements = spans
      .map((span): TraceLaneSpan => {
        const timing = spanTiming(span)
        const offset = (timing.start - start) / extent
        const size = timing.duration / extent
        // On a 15rem minimum plot, a tenth of the axis provides a 24px target.
        // Center short targets over their intervals, clamping at the extremes.
        const hitSize = Math.max(0.1, size)
        const hitOffset = Math.min(1 - hitSize, Math.max(0, offset - (hitSize - size) / 2))
        return {
          span,
          kind: span.kind ?? "work",
          start: timing.start - start,
          duration: timing.duration,
          offset,
          size,
          hitOffset,
          hitSize,
        }
      })
      .sort((a, b) => a.hitOffset - b.hitOffset || a.offset - b.offset)

    const tracks: TraceLaneSpan[][] = []
    const ends: number[] = []
    for (const placement of placements) {
      let index = ends.findIndex((end) => end <= placement.hitOffset + 1e-9)
      if (index < 0) index = tracks.length
      ;(tracks[index] ??= []).push(placement)
      ends[index] = placement.hitOffset + placement.hitSize
    }
    layout.push({ ...lane, tracks })
  }

  return { start, elapsed, lanes: layout }
}

export function formatTraceTime(ms: number) {
  return ms < 1000 ? `${Number(ms.toFixed(1))} ms` : `${Number((ms / 1000).toFixed(2))} s`
}
