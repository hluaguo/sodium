"use client"
import { useMemo, useState, type CSSProperties } from "react"
import {
  Waterfall,
  WaterfallHeaderRow,
  WaterfallColumnHeader,
  WaterfallAxis,
  WaterfallTick,
  WaterfallRow,
  WaterfallRowHeader,
  WaterfallCell,
  WaterfallBar,
  WaterfallIndicator,
} from "@/components/ui/waterfall"
import { StatusIndicator } from "@/components/ui/status-indicator"
import { StatusGlyph } from "@/components/ui/status-glyph"
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control"
import { CopyButton } from "@/components/ui/copy-button"
import { Button } from "@/components/ui/button"
import {
  formatTraceTime,
  inspectTrace,
  laneMetrics,
  runStatuses,
  traceBarStyle,
  traceCategories,
  traceDetail,
  tracePhaseLabels,
  traceTicks,
  type ExecutionRun,
  type TraceFilter,
  type TraceLaneLayout,
  type TraceSpan,
  type TraceView,
} from "@/lib/sodium-execution-inspector"
import "./block-layout.css"
import "./execution-inspector.css"

export type { ExecutionRun, TraceLane, TraceSpan } from "@/lib/sodium-execution-inspector"

export type ExecutionInspectorProps = {
  run?: ExecutionRun
  onDecision?: (decision: "approved" | "rejected") => void
  onRetry?: () => void
  onSpanChange?: (span: TraceSpan) => void
}

export function ExecutionInspector(props: ExecutionInspectorProps = {}) {
  return (
    <section data-sodium-block="execution-inspector" data-block-shell="" aria-label="Execution inspector">
      {props.run ? (
        <RunInspector {...props} key={props.run.id} run={props.run} />
      ) : (
        <p data-block-muted="">No run selected.</p>
      )}
    </section>
  )
}

function RunInspector(props: ExecutionInspectorProps & { run: ExecutionRun }) {
  const [selected, setSelected] = useState("")
  const [view, setView] = useState<TraceView>("lanes")
  const [filter, setFilter] = useState<TraceFilter>("all")
  const [expanded, setExpanded] = useState<string[]>()
  const [decision, setDecision] = useState<"complete" | "failed">()
  const trace = useMemo(() => inspectTrace(props.run, filter, decision), [props.run, filter, decision])
  const current = traceDetail(trace, selected)
  const status = props.run.status ?? decision ?? (trace.review ? "waiting" : "idle")

  const select = (value: string | null) => {
    const span = trace.rows.find((row) => row.value === value)
    if (!span) return
    const changed = current?.span.value !== value
    setSelected(span.value)
    if (changed) props.onSpanChange?.(span)
  }

  const decide = (value: "approved" | "rejected") => {
    if (status !== "waiting" || !trace.review) return
    setSelected(trace.review.value)
    if (props.run.status === undefined) setDecision(value === "approved" ? "complete" : "failed")
    props.onDecision?.(value)
  }

  return (
    <>
      <header data-block-topbar="">
        <div data-block-title-group="">
          <h2>{props.run.title}</h2>
          <span data-block-mono="" data-block-xs="">
            {props.run.id}
          </span>
        </div>
        <StatusIndicator {...runStatuses[status]} />
        <dl data-execution-stats="">
          <div>
            <dt>Elapsed</dt>
            <dd>{formatTraceTime(trace.elapsed)}</dd>
          </div>
          <div>
            <dt>Spans</dt>
            <dd>{trace.count}</dd>
          </div>
          {props.run.context !== undefined && (
            <div>
              <dt>Context</dt>
              <dd>{props.run.context}</dd>
            </div>
          )}
          {trace.parallel && (
            <div>
              <dt>Lanes</dt>
              <dd>{props.run.lanes?.length}</dd>
            </div>
          )}
        </dl>
      </header>

      <div data-block-main-side="" data-execution-parallel={trace.parallel ? "" : undefined}>
        <div data-block-pane="">
          {(trace.parallel || trace.filters.length > 1) && (
            <div data-execution-toolbar="">
              {trace.parallel && (
                <SegmentedControl<TraceView>
                  size="xs"
                  aria-label="Trace view"
                  value={view}
                  onValueChange={(next) => next && setView(next)}
                >
                  <SegmentedControlItem value="lanes">Lanes</SegmentedControlItem>
                  <SegmentedControlItem value="waterfall">Waterfall</SegmentedControlItem>
                </SegmentedControl>
              )}
              {trace.filters.length > 1 && (
                <SegmentedControl<TraceFilter>
                  data-execution-filter=""
                  size="xs"
                  aria-label="Span category"
                  value={trace.filter}
                  onValueChange={(next) => next && setFilter(next)}
                >
                  {trace.filters.map((key) => (
                    <SegmentedControlItem key={key} value={key}>
                      {traceCategories[key]}
                    </SegmentedControlItem>
                  ))}
                </SegmentedControl>
              )}
            </div>
          )}
          {trace.parallel && view === "lanes" ? (
            <ParallelTrace
              lanes={trace.parallel.lanes}
              elapsed={trace.elapsed}
              value={current?.span.value}
              onSelect={select}
            />
          ) : (
            <Waterfall
              aria-label="Execution trace"
              items={trace.items}
              range={trace.range}
              value={current?.span.value}
              onValueChange={select}
              expanded={expanded ?? props.run.defaultExpanded ?? []}
              onExpandedChange={setExpanded}
              format={formatTraceTime}
            >
              <WaterfallHeaderRow>
                <WaterfallColumnHeader>Span</WaterfallColumnHeader>
                <WaterfallColumnHeader aria-label="Timeline">
                  <WaterfallAxis>
                    {(trace.elapsed ? traceTicks : [0]).map((tick) => (
                      <WaterfallTick key={tick} time={trace.range[0] + tick * trace.elapsed}>
                        {formatTraceTime(tick * trace.elapsed)}
                      </WaterfallTick>
                    ))}
                  </WaterfallAxis>
                </WaterfallColumnHeader>
                <WaterfallColumnHeader>Duration</WaterfallColumnHeader>
              </WaterfallHeaderRow>
              {trace.rows.map((row) => (
                <WaterfallRow key={row.value} value={row.value} data-status={row.status} aria-description={row.status}>
                  <WaterfallRowHeader>
                    {row.children?.length ? <WaterfallIndicator /> : null}
                    {row.status && <StatusGlyph status={row.status} />}
                    <span data-execution-label="" title={row.label}>
                      {row.label}
                    </span>
                  </WaterfallRowHeader>
                  <WaterfallBar />
                  <WaterfallCell>{formatTraceTime(row.duration)}</WaterfallCell>
                </WaterfallRow>
              ))}
            </Waterfall>
          )}
        </div>

        <aside data-block-pane="rail">
          {current ? (
            <div data-block-inspector="">
              <div data-block-compact="">
                <div data-execution-detail-heading="">
                  {current.span.status && <StatusGlyph status={current.span.status} />}
                  <h3>{current.span.label}</h3>
                  {current.span.category && (
                    <span data-execution-category="">{traceCategories[current.span.category]}</span>
                  )}
                  <span data-block-xs="" data-block-mono="">
                    {current.timingLabel}
                  </span>
                </div>
                {current.span.detail && <p data-block-muted="">{current.span.detail}</p>}
              </div>
              <dl data-block-props="">
                {current.properties.map((entry, index) => (
                  <div key={index} data-block-prop="">
                    <dt>{entry[0]}</dt>
                    <dd>{entry[1]}</dd>
                  </div>
                ))}
              </dl>
              {current.payloads.map((entry) => (
                <div key={entry[0]} data-execution-payload="">
                  <div data-block-row="">
                    <span>{entry[0]}</span>
                    <CopyButton
                      variant="ghost"
                      size="icon"
                      text={entry[1]}
                      aria-label={`Copy ${entry[0].toLowerCase()}`}
                    />
                  </div>
                  <pre>
                    <code>{entry[1]}</code>
                  </pre>
                </div>
              ))}
              {current.span.value === props.run.reviewSpan &&
                status === "waiting" &&
                (props.run.status === undefined || props.onDecision) && (
                  <div data-block-actions="">
                    <Button variant="outline" size="sm" onClick={() => decide("rejected")}>
                      Reject run
                    </Button>
                    <Button
                      size="sm"
                      data-agent-confirm="Approve the selected run after reviewing its details."
                      onClick={() => decide("approved")}
                    >
                      Approve run
                    </Button>
                  </div>
                )}
              {status === "failed" && (decision || props.onRetry) && (
                <div data-block-actions="">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      props.onRetry?.()
                      setDecision(undefined)
                      setFilter("all")
                      setSelected(props.run.reviewSpan ?? "")
                    }}
                  >
                    Retry run
                  </Button>
                </div>
              )}
              {decision === "complete" && (
                <p data-block-success="" role="status">
                  Run approved and completed.
                </p>
              )}
            </div>
          ) : (
            <p data-block-muted="">No spans recorded.</p>
          )}
        </aside>
      </div>
    </>
  )
}

function ParallelTrace(props: {
  lanes: TraceLaneLayout[]
  elapsed: number
  value?: string
  onSelect: (value: string) => void
}) {
  return (
    <div data-execution-lanes-scroll="">
      <section data-execution-lanes="" aria-label="Parallel agent timeline">
        <div data-execution-axis="" aria-hidden="true">
          {traceTicks.map((tick) => (
            <span key={tick}>
              <span>{formatTraceTime(props.elapsed * tick)}</span>
            </span>
          ))}
        </div>
        {props.lanes.map((lane) => (
          <section key={lane.id} data-execution-lane="" aria-label={`${lane.label} lane`}>
            <header data-execution-lane-heading="">
              <h3>{lane.label}</h3>
              <span data-execution-lane-metrics="" data-block-xs="" data-block-mono="">
                {laneMetrics(lane)}
              </span>
            </header>
            {lane.tracks.length ? (
              lane.tracks.map((track, index) => (
                <div key={index} data-execution-lane-track="">
                  {track.map((item) => (
                    <Button
                      key={item.span.value}
                      variant="ghost"
                      size="sm"
                      data-execution-span=""
                      data-kind={item.kind}
                      data-status={item.span.status}
                      data-category={item.span.category}
                      data-short={item.size < item.hitSize ? "" : undefined}
                      aria-label={`${item.span.label} (${lane.label})`}
                      aria-pressed={props.value === item.span.value ? "true" : "false"}
                      aria-description={`${item.span.status ?? tracePhaseLabels[item.kind]}, starts at ${formatTraceTime(item.start)}, lasts ${formatTraceTime(item.duration)}`}
                      title={`${item.span.label} · ${formatTraceTime(item.duration)}`}
                      style={traceBarStyle(item) as CSSProperties}
                      onClick={() => props.onSelect(item.span.value)}
                    >
                      <span data-execution-lane-bar="">
                        <span data-execution-caption="">
                          {item.span.status && <StatusGlyph status={item.span.status} />}
                          <span data-execution-label="">{item.span.label}</span>
                        </span>
                        <span data-execution-duration="">{formatTraceTime(item.duration)}</span>
                      </span>
                    </Button>
                  ))}
                </div>
              ))
            ) : (
              <p data-block-xs="">No spans</p>
            )}
          </section>
        ))}
      </section>
    </div>
  )
}
