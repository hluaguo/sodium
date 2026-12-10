"use client"
import { useMemo, useState } from "react"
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
import { runStatuses, summarizeTrace, type ExecutionRun } from "@/lib/sodium-execution-inspector"
import "./block-layout.css"
import "./execution-inspector.css"

export type { ExecutionRun, TraceSpan } from "@/lib/sodium-execution-inspector"

function useBlockState<T>(initial: () => T) {
  const [value, set] = useState(initial)
  return [() => value, set] as const
}

export type ExecutionInspectorProps = {
  run?: ExecutionRun
  onDecision?: (decision: "approved" | "rejected") => void
  onRetry?: () => void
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
  const [selected, setSelected] = useBlockState(() => "")
  const [decision, setDecision] = useBlockState<"complete" | "failed" | undefined>(() => undefined)
  const trace = useMemo(() => summarizeTrace(props.run.spans), [props.run.spans])
  const review = () => trace.rows.find((row) => row.value === props.run.reviewSpan)
  const detail = () => trace.rows.find((row) => row.value === selected()) ?? review() ?? trace.rows[0]
  const status = () => decision() ?? (review() ? "waiting" : "idle")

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
          <strong>{trace.elapsed < 1000 ? `${trace.elapsed} ms` : `${trace.elapsed / 1000}s`}</strong>
        </div>
        <div data-block-kpi="">
          <span data-block-xs="">Steps</span>
          <strong>{trace.rows.length}</strong>
        </div>
        {props.run.context !== undefined && (
          <div data-block-kpi="">
            <span data-block-xs="">Context</span>
            <strong>{props.run.context}</strong>
          </div>
        )}
      </div>

      <div data-block-main-side="">
        <div data-block-pane="">
          <Waterfall
            aria-label="Execution trace"
            items={props.run.spans}
            value={detail()?.value}
            onValueChange={(value) => {
              if (value) setSelected(value)
            }}
            defaultExpanded={props.run.defaultExpanded}
          >
            <WaterfallHeaderRow>
              <WaterfallColumnHeader>Step</WaterfallColumnHeader>
              <WaterfallColumnHeader>
                <WaterfallAxis maxTicks={4} />
              </WaterfallColumnHeader>
            </WaterfallHeaderRow>
            {trace.rows.map((row) => (
              <WaterfallRow key={row.value} value={row.value}>
                <WaterfallRowHeader>
                  {row.children?.length ? <WaterfallIndicator /> : null}
                  {row.label}
                </WaterfallRowHeader>
                <WaterfallBar />
              </WaterfallRow>
            ))}
          </Waterfall>
        </div>

        <aside data-block-pane="rail">
          <div data-block-inspector="">
            <div data-block-row="">
              <h3>{detail()?.label ?? "Step details"}</h3>
              <span data-block-mono="" data-block-xs="">
                {detail()?.duration ?? 0} ms
              </span>
            </div>

            <p data-block-muted="">{detail()?.detail}</p>

            <dl data-block-props="">
              {(detail()?.metadata ?? []).map((entry) => (
                <div key={entry[0]} data-block-prop="">
                  <dt>{entry[0]}</dt>
                  <dd data-block-mono="">{entry[1]}</dd>
                </div>
              ))}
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
