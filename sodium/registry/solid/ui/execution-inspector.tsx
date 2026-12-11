import { createSignal, createMemo, For, Show } from "solid-js"
import {
  Waterfall,
  WaterfallHeaderRow,
  WaterfallColumnHeader,
  WaterfallAxis,
  WaterfallRow,
  WaterfallRowHeader,
  WaterfallBar,
  WaterfallIndicator,
} from "@/components/ui/waterfall"
import { StatusIndicator } from "@/components/ui/status-indicator"
import { Button } from "@/components/ui/button"
import {
  formatTraceTime,
  layoutTraceLanes,
  runStatuses,
  summarizeTrace,
  tracePhaseLabels,
  type ExecutionRun,
  type TraceSpan,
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
  const [selected, setSelected] = createSignal(() => "")
  const [decision, setDecision] = createSignal<"complete" | "failed" | undefined>(() => undefined)
  const trace = createMemo(() => summarizeTrace(props.run.spans))
  const parallel = createMemo(() =>
    props.run.lanes?.length ? layoutTraceLanes(props.run.spans, props.run.lanes) : undefined,
  )
  const review = () => trace().rows.find((row) => row.value === props.run.reviewSpan)
  const detail = () => trace().rows.find((row) => row.value === selected()) ?? review() ?? trace().rows[0]
  const detailLane = () =>
    parallel()?.lanes.find((lane) =>
      lane.tracks.some((track) => track.some((item) => item.span.value === detail()?.value)),
    )
  const detailTiming = () =>
    detailLane()
      ?.tracks.flat()
      .find((item) => item.span.value === detail()?.value)
  const status = () => decision() ?? (review() ? "waiting" : "idle")

  const select = (value: string | null) => {
    const span = trace().rows.find((row) => row.value === value)
    if (!span) return
    const changed = detail()?.value !== value
    setSelected(span.value)
    if (changed) props.onSpanChange?.(span)
  }

  const decide = (value: "approved" | "rejected") => {
    if (status() !== "waiting") return
    props.onDecision?.(value)
    setDecision(value === "approved" ? "complete" : "failed")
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
      </header>

      <div data-block-kpi-band="">
        <div data-block-kpi="">
          <span data-block-xs="">Elapsed</span>
          <strong>{trace().elapsed < 1000 ? `${trace().elapsed} ms` : `${trace().elapsed / 1000}s`}</strong>
        </div>
        <div data-block-kpi="">
          <span data-block-xs="">Steps</span>
          <strong>{trace().rows.length}</strong>
        </div>
        {props.run.context !== undefined && (
          <div data-block-kpi="">
            <span data-block-xs="">Context</span>
            <strong>{props.run.context}</strong>
          </div>
        )}
      </div>

      <div data-block-main-side="" data-execution-parallel={parallel() ? "" : undefined}>
        <div data-block-pane="">
          {parallel() ? (
            <ParallelTrace layout={parallel()!} value={detail()?.value} onSelect={select} />
          ) : (
            <Waterfall
              aria-label="Execution trace"
              items={props.run.spans}
              value={detail()?.value}
              onValueChange={select}
              defaultExpanded={props.run.defaultExpanded}
            >
              <WaterfallHeaderRow>
                <WaterfallColumnHeader>Step</WaterfallColumnHeader>
                <WaterfallColumnHeader>
                  <WaterfallAxis maxTicks={4} />
                </WaterfallColumnHeader>
              </WaterfallHeaderRow>
              <For each={trace().rows}>
                {(row) => (
                  <WaterfallRow value={row.value}>
                    <WaterfallRowHeader>
                      {row.children?.length ? <WaterfallIndicator /> : null}
                      {row.label}
                    </WaterfallRowHeader>
                    <WaterfallBar />
                  </WaterfallRow>
                )}
              </For>
            </Waterfall>
          )}
        </div>

        <aside data-block-pane="rail">
          <div data-block-inspector="">
            <div data-block-row="">
              <h3>{detail()?.label ?? "Step details"}</h3>
              <span data-block-mono="" data-block-xs="">
                {parallel() ? formatTraceTime(detailTiming()?.duration ?? 0) : `${detail()?.duration ?? 0} ms`}
              </span>
            </div>

            <p data-block-muted="">{detail()?.detail}</p>

            <dl data-block-props="">
              {detailLane() && (
                <>
                  <div data-block-prop="">
                    <dt>Agent</dt>
                    <dd>{detailLane()!.label}</dd>
                  </div>
                  <div data-block-prop="">
                    <dt>Phase</dt>
                    <dd>{tracePhaseLabels[detailTiming()?.kind ?? "work"]}</dd>
                  </div>
                  <div data-block-prop="">
                    <dt>Starts at</dt>
                    <dd data-block-mono="">{formatTraceTime(detailTiming()?.start ?? 0)}</dd>
                  </div>
                </>
              )}
              <For each={detail()?.metadata ?? []}>
                {(entry) => (
                  <div data-block-prop="">
                    <dt>{entry[0]}</dt>
                    <dd data-block-mono="">{entry[1]}</dd>
                  </div>
                )}
              </For>
            </dl>

            {detail()?.value === props.run.reviewSpan && status() === "waiting" ? (
              <>
                <div data-block-note="warning">
                  <p data-block-muted="">The next step requires your approval.</p>
                </div>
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
              </>
            ) : null}

            {status() === "failed" ? (
              <div data-block-actions="">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    props.onRetry?.()
                    setDecision(undefined)
                    setSelected(props.run.reviewSpan ?? "")
                  }}
                >
                  Retry run
                </Button>
              </div>
            ) : null}

            {status() === "complete" ? (
              <div data-block-note="success">
                <p data-block-success="" role="status">
                  Run approved and completed.
                </p>
              </div>
            ) : null}
          </div>
        </aside>
      </div>
    </>
  )
}

function ParallelTrace(props: {
  layout: ReturnType<typeof layoutTraceLanes>
  value?: string
  onSelect: (value: string) => void
}) {
  return (
    <div data-execution-lanes-scroll="">
      <section data-execution-lanes="" aria-label="Parallel agent timeline">
        <div data-execution-axis="" aria-hidden="true">
          <span>{formatTraceTime(0)}</span>
          {props.layout.elapsed > 0 && (
            <>
              <span>{formatTraceTime(props.layout.elapsed / 2)}</span>
              <span>{formatTraceTime(props.layout.elapsed)}</span>
            </>
          )}
        </div>
        <For each={props.layout.lanes}>
          {(lane) => (
            <section data-execution-lane="" aria-label={`${lane.label} lane`}>
              <header data-execution-lane-heading="">
                <h3>{lane.label}</h3>
                <div data-execution-lane-metrics="" data-block-xs="" data-block-mono="">
                  {lane.context !== undefined && <span>{lane.context} context</span>}
                  {lane.cost !== undefined && <span>{lane.cost}</span>}
                </div>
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
                          aria-label={`${item.span.label} (${lane.label})`}
                          aria-pressed={props.value === item.span.value ? "true" : "false"}
                          aria-description={`${tracePhaseLabels[item.kind]}; starts at ${formatTraceTime(item.start)}, lasts ${formatTraceTime(item.duration)}`}
                          title={`${item.span.label} · ${formatTraceTime(item.duration)}`}
                          style={{
                            "--_hit-offset": `${item.hitOffset * 100}%`,
                            "--_hit-size": `${item.hitSize * 100}%`,
                            "--_bar-offset": `${((item.offset - item.hitOffset) / item.hitSize) * 100}%`,
                            "--_bar-size": `${(item.size / item.hitSize) * 100}%`,
                          }}
                          onClick={() => props.onSelect(item.span.value)}
                        >
                          <span data-execution-lane-bar="">{item.span.label}</span>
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
