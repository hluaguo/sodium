import type { WaterfallDataItem } from "@ui-sdk/core/waterfall"

export type TraceSpan = Omit<WaterfallDataItem, "children"> & {
  children?: TraceSpan[]
  detail?: string
  metadata?: [string, string][]
}

export type ExecutionRun = {
  id: string
  title: string
  spans: TraceSpan[]
  context?: string
  reviewSpan?: string
  defaultExpanded?: string[]
}

export const runStatuses = {
  idle: { status: "idle", label: "Ready" },
  waiting: { status: "warning", label: "Awaiting approval" },
  complete: { status: "success", label: "Complete" },
  failed: { status: "error", label: "Rejected" },
} as const

export function summarizeTrace(spans: readonly TraceSpan[]) {
  const rows: TraceSpan[] = []
  let start = Infinity
  let end = -Infinity
  function visit(span: TraceSpan) {
    rows.push(span)
    start = Math.min(start, span.start)
    end = Math.max(end, span.start + span.duration)
    span.children?.forEach(visit)
  }
  spans.forEach(visit)
  return { rows, elapsed: rows.length ? end - start : 0 }
}
