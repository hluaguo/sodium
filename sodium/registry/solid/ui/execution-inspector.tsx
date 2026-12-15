import { createMemo, createSignal, For, Show } from "solid-js"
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
      <Show when={props.run?.id} keyed fallback={<p data-block-muted="">No run selected.</p>}>
        <RunInspector {...props} run={props.run!} />
      </Show>
    </section>
  )
}

function RunInspector(props: ExecutionInspectorProps & { run: ExecutionRun }) {
  const [selected, setSelected] = createSignal("")
  const [view, setView] = createSignal<TraceView>("lanes")
  const [filter, setFilter] = createSignal<TraceFilter>("all")
  const [expanded, setExpanded] = createSignal<string[]>()
  const [decision, setDecision] = createSignal<"complete" | "failed">()
  const trace = createMemo(() => inspectTrace(props.run, filter(), decision()))
  const detail = createMemo(() => traceDetail(trace(), selected()))
  const status = () => props.run.status ?? decision() ?? (trace().review ? "waiting" : "idle")

  const select = (value: string | null) => {
    const span = trace().rows.find((row) => row.value === value)
    if (!span) return
    const changed = detail()?.span.value !== value
    setSelected(span.value)
    if (changed) props.onSpanChange?.(span)
  }

  const decide = (value: "approved" | "rejected") => {
    if (status() !== "waiting" || !trace().review) return
    setSelected(trace().review!.value)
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
        <StatusIndicator {...runStatuses[status()]} />
        <dl data-execution-stats="">
          <div>
            <dt>Elapsed</dt>
            <dd>{formatTraceTime(trace().elapsed)}</dd>
          </div>
          <div>
            <dt>Spans</dt>
            <dd>{trace().count}</dd>
          </div>
          {props.run.context !== undefined && (
            <div>
              <dt>Context</dt>
              <dd>{props.run.context}</dd>
            </div>
          )}
          {trace().parallel && (
            <div>
              <dt>Lanes</dt>
              <dd>{props.run.lanes?.length}</dd>
            </div>
          )}
        </dl>
      </header>

      <div data-block-main-side="" data-execution-parallel={trace().parallel ? "" : undefined}>
        <div data-block-pane="">
          {(trace().parallel || trace().filters.length > 1) && (
            <div data-execution-toolbar="">
              {trace().parallel && (
                <SegmentedControl<TraceView>
                  size="xs"
                  aria-label="Trace view"
                  value={view()}
                  onValueChange={(next) => next && setView(next)}
                >
                  <SegmentedControlItem value="lanes">Lanes</SegmentedControlItem>
                  <SegmentedControlItem value="waterfall">Waterfall</SegmentedControlItem>
                </SegmentedControl>
              )}
              {trace().filters.length > 1 && (
                <SegmentedControl<TraceFilter>
                  data-execution-filter=""
                  size="xs"
                  aria-label="Span category"
                  value={trace().filter}
                  onValueChange={(next) => next && setFilter(next)}
                >
                  <For each={trace().filters}>
                    {(key) => <SegmentedControlItem value={key}>{traceCategories[key]}</SegmentedControlItem>}
                  </For>
                </SegmentedControl>
              )}
            </div>
          )}
          {trace().parallel && view() === "lanes" ? (
            <ParallelTrace
              lanes={trace().parallel!.lanes}
              elapsed={trace().elapsed}
              value={detail()?.span.value}
              onSelect={select}
            />
          ) : (
            <Waterfall
              aria-label="Execution trace"
              items={trace().items}
              range={trace().range}
              value={detail()?.span.value}
              onValueChange={select}
              expanded={expanded() ?? props.run.defaultExpanded ?? []}
              onExpandedChange={setExpanded}
              format={formatTraceTime}
            >
              <WaterfallHeaderRow>
                <WaterfallColumnHeader>Span</WaterfallColumnHeader>
                <WaterfallColumnHeader aria-label="Timeline">
                  <WaterfallAxis>
                    <For each={trace().elapsed ? traceTicks : [0]}>
                      {(tick) => (
                        <WaterfallTick time={trace().range[0] + tick * trace().elapsed}>
                          {formatTraceTime(tick * trace().elapsed)}
                        </WaterfallTick>
                      )}
                    </For>
                  </WaterfallAxis>
                </WaterfallColumnHeader>
                <WaterfallColumnHeader>Duration</WaterfallColumnHeader>
              </WaterfallHeaderRow>
              <For each={trace().rows}>
                {(row) => (
                  <WaterfallRow value={row.value} data-status={row.status} aria-description={row.status}>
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
                )}
              </For>
            </Waterfall>
          )}
        </div>

        <aside data-block-pane="rail">
          <Show when={detail()} fallback={<p data-block-muted="">No spans recorded.</p>}>
            {(current) => (
              <div data-block-inspector="">
                <div data-block-compact="">
                  <div data-execution-detail-heading="">
                    {current().span.status && <StatusGlyph status={current().span.status!} />}
                    <h3>{current().span.label}</h3>
                    {current().span.category && (
                      <span data-execution-category="">{traceCategories[current().span.category!]}</span>
                    )}
                    <span data-block-xs="" data-block-mono="">
                      {current().timingLabel}
                    </span>
                  </div>
                  {current().span.detail && <p data-block-muted="">{current().span.detail}</p>}
                </div>
                <dl data-block-props="">
                  <For each={current().properties}>
                    {(entry) => (
                      <div data-block-prop="">
                        <dt>{entry[0]}</dt>
                        <dd>{entry[1]}</dd>
                      </div>
                    )}
                  </For>
                </dl>
                <For each={current().payloads}>
                  {(entry) => (
                    <div data-execution-payload="">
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
                  )}
                </For>
                {current().span.value === props.run.reviewSpan &&
                  status() === "waiting" &&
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
                {status() === "failed" && (decision() || props.onRetry) && (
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
                {decision() === "complete" && (
                  <p data-block-success="" role="status">
                    Run approved and completed.
                  </p>
                )}
              </div>
            )}
          </Show>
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
          <For each={traceTicks}>
            {(tick) => (
              <span>
                <span>{formatTraceTime(props.elapsed * tick)}</span>
              </span>
            )}
          </For>
        </div>
        <For each={props.lanes}>
          {(lane) => (
            <section data-execution-lane="" aria-label={`${lane.label} lane`}>
              <header data-execution-lane-heading="">
                <h3>{lane.label}</h3>
                <span data-execution-lane-metrics="" data-block-xs="" data-block-mono="">
                  {laneMetrics(lane)}
                </span>
              </header>
              <For each={lane.tracks} fallback={<p data-block-xs="">No spans</p>}>
                {(track) => (
                  <div data-execution-lane-track="">
                    <For each={track}>
                      {(item) => (
                        <Button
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
                          style={traceBarStyle(item)}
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
                      )}
                    </For>
                  </div>
                )}
              </For>
            </section>
          )}
        </For>
      </section>
    </div>
  )
}
