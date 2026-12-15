import type { WaterfallDataItem } from "@ui-sdk/core/waterfall"

export type TraceSpan = Omit<WaterfallDataItem, "children"> & {
  children?: TraceSpan[]
  detail?: string
  metadata?: [string, string][]
  lane?: string
  kind?: "work" | "fork" | "wait" | "join"
  category?: "model" | "tool" | "subagent" | "gate"
  status?: "running" | "complete" | "waiting" | "error"
  tokens?: string
  input?: string
  output?: string
}

export type TraceLane = {
  id: string
  label: string
  meta?: string
  context?: string
  cost?: string
}

export type ExecutionRun = {
  id: string
  title: string
  spans: TraceSpan[]
  status?: "idle" | "running" | "waiting" | "complete" | "failed"
  context?: string
  reviewSpan?: string
  defaultExpanded?: string[]
  lanes?: readonly TraceLane[]
}

export const runStatuses = {
  idle: { status: "idle", label: "Ready" },
  running: { status: "running", label: "Running" },
  waiting: { status: "warning", label: "Awaiting approval" },
  complete: { status: "success", label: "Complete" },
  failed: { status: "error", label: "Rejected" },
} as const

export const traceCategories = {
  all: "All",
  model: "Model",
  tool: "Tool",
  subagent: "Agent",
  gate: "Gate",
} as const

export type TraceFilter = keyof typeof traceCategories
export type TraceView = "lanes" | "waterfall"
export const traceTicks = [0, 0.25, 0.5, 0.75, 1]

function spanTiming(span: TraceSpan) {
  const start = Number.isFinite(span.start) ? span.start : 0
  const duration = Number.isFinite(span.duration) ? Math.max(0, span.duration) : 0
  return { start, duration }
}

function measureTrace(spans: readonly TraceSpan[]) {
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
  return { rows, start: rows.length ? start : 0, elapsed: rows.length ? end - start : 0 }
}

export function summarizeTrace(spans: readonly TraceSpan[]) {
  const { rows, elapsed } = measureTrace(spans)
  return { rows, elapsed }
}

export type TraceLaneSpan = {
  span: TraceSpan
  kind: NonNullable<TraceSpan["kind"]>
  start: number
  duration: number
  offset: number
  size: number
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

export function layoutTraceLanes(
  spans: readonly TraceSpan[],
  lanes: readonly TraceLane[],
  filter: TraceFilter = "all",
) {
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
    if (filter === "all" || span.category === filter) groups.get(key)!.spans.push(span)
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
    if (filter !== "all" && !spans.length) continue
    const placements = spans
      .map((span): TraceLaneSpan => {
        const timing = spanTiming(span)
        const offset = (timing.start - start) / extent
        const size = timing.duration / extent
        const hitSize = Math.max(span.status || span.category ? 0.28 : 0.1, size)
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
      .sort((a, b) => a.offset - b.offset || b.size - a.size)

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

function matchingSpans(spans: TraceSpan[], filter: TraceFilter): TraceSpan[] {
  return spans.flatMap((span) => {
    const children = span.children && matchingSpans(span.children, filter)
    if (span.category !== filter) return children ?? []
    return children ? { ...span, children } : span
  })
}

function resolveReview(spans: TraceSpan[], review: string, status: "complete" | "error"): TraceSpan[] {
  return spans.map((span) => {
    if (span.value === review && span.status === "waiting") return { ...span, status }
    return span.children ? { ...span, children: resolveReview(span.children, review, status) } : span
  })
}

export function inspectTrace(run: ExecutionRun, category: TraceFilter, decision?: "complete" | "failed") {
  const spans =
    !run.status && run.reviewSpan && decision
      ? resolveReview(run.spans, run.reviewSpan, decision === "failed" ? "error" : "complete")
      : run.spans
  const { rows, start, elapsed } = measureTrace(spans)
  const filters = (Object.keys(traceCategories) as TraceFilter[]).filter(
    (key) => key === "all" || rows.some((row) => row.category === key),
  )
  const filter = filters.includes(category) ? category : "all"
  const items = filter === "all" ? spans : matchingSpans(spans, filter)
  const parallel = run.lanes?.length ? layoutTraceLanes(spans, run.lanes, filter) : undefined
  const range: [number, number] = [start, start + elapsed]
  return {
    elapsed,
    range,
    count: rows.length,
    review: rows.find((row) => row.value === run.reviewSpan),
    filters,
    filter,
    parallel,
    items,
    rows: filter === "all" ? rows : measureTrace(items).rows,
  }
}

function offsetLabel(ms: number) {
  const seconds = Number((ms / 1000).toFixed(4))
  return `+${Number.isInteger(seconds) ? seconds.toFixed(1) : seconds} s`
}

export function traceDetail(trace: ReturnType<typeof inspectTrace>, selected: string) {
  const span =
    trace.rows.find((row) => row.value === selected) ??
    trace.rows.find((row) => row.value === trace.review?.value) ??
    trace.rows[0]
  if (!span) return
  const lane = trace.parallel?.lanes.find((item) =>
    item.tracks.some((track) => track.some((bar) => bar.span.value === span.value)),
  )
  const timing = spanTiming(span)
  const start = timing.start - trace.range[0]
  const properties: [string, string][] = []
  if (lane) properties.push(["Agent", lane.label])
  if (lane || span.kind) properties.push(["Phase", tracePhaseLabels[span.kind ?? "work"]])
  if (span.tokens !== undefined) properties.push(["Tokens", span.tokens])
  properties.push(
    ["Starts at", start < 1000 ? formatTraceTime(start) : `${Number((start / 1000).toFixed(4))} s`],
    ...(span.metadata ?? []),
  )
  const payloads: [string, string][] = []
  if (span.input !== undefined) payloads.push(["Input", span.input])
  if (span.output !== undefined) payloads.push(["Output", span.output])
  const timingLabel = `${offsetLabel(start)} → ${offsetLabel(start + timing.duration)} · ${formatTraceTime(timing.duration)}`
  return { span, properties, payloads, timingLabel }
}

export function laneMetrics(lane: TraceLaneLayout) {
  const entries = [lane.meta]
  if (lane.context !== undefined) entries.push(`${lane.context} context`)
  if (lane.cost !== undefined) entries.push(lane.cost)
  const bars = lane.tracks.flat()
  if (lane.meta && bars.length) {
    const start = Math.min(...bars.map((bar) => bar.start))
    const end = Math.max(...bars.map((bar) => bar.start + bar.duration))
    entries.push(formatTraceTime(end - start))
  }
  return entries.filter(Boolean).join(" · ")
}

export function traceBarStyle(item: TraceLaneSpan) {
  return {
    "--_hit-offset": `${item.hitOffset * 100}%`,
    "--_hit-size": `${item.hitSize * 100}%`,
    "--_bar-offset": `${((item.offset - item.hitOffset) / item.hitSize) * 100}%`,
    "--_bar-size": `${(item.size / item.hitSize) * 100}%`,
  }
}
