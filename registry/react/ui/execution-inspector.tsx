"use client"
import { useState } from "react"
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
import { trace, traceDetails, traceMeta } from "@/lib/sodium-blocks-data"
import "./block-shell.css"

function useBlockState<T>(initial: () => T) {
  const [value, set] = useState(initial)
  return [() => value, set] as const
}

export type ExecutionInspectorProps = { onDecision?: (decision: "approved" | "rejected") => void; onRetry?: () => void }
const rows = trace.flatMap((span) => [span, ...(span.children ?? [])])

export function ExecutionInspector(props: ExecutionInspectorProps = {}) {
  const [selected, setSelected] = useBlockState(() => "review")
  const [status, setStatus] = useBlockState<"waiting" | "complete" | "failed">(() => "waiting")
  const detail = () => rows.find((row) => row.value === selected())
  const meta = () => traceMeta[selected()] ?? []

  const decide = (value: "approved" | "rejected") => {
    if (status() !== "waiting") return
    props.onDecision?.(value)
    setStatus(value === "approved" ? "complete" : "failed")
  }

  return (
    <section data-sodium-block="execution-inspector" aria-label="Execution inspector">
      <header data-block-topbar="">
        <div data-block-title-group="">
          <h2>Weekly report run</h2>
          <span data-block-mono="" data-block-xs="">
            RUN-0248
          </span>
        </div>
        <StatusIndicator
          status={status() === "waiting" ? "warning" : status() === "complete" ? "success" : "error"}
          label={status() === "waiting" ? "Awaiting approval" : status() === "complete" ? "Complete" : "Rejected"}
        />
      </header>

      <div data-block-kpi-band="">
        <div data-block-kpi="">
          <span data-block-xs="">Elapsed</span>
          <strong>1.8s</strong>
        </div>
        <div data-block-kpi="">
          <span data-block-xs="">Steps</span>
          <strong>6</strong>
        </div>
        <div data-block-kpi="">
          <span data-block-xs="">Context</span>
          <strong>8.4K</strong>
        </div>
      </div>

      <div data-block-main-side="">
        <div data-block-pane="">
          <Waterfall
            aria-label="Execution trace"
            items={trace}
            value={selected()}
            onValueChange={(value) => {
              if (value) setSelected(value)
            }}
            defaultExpanded={["retrieve"]}
          >
            <WaterfallHeaderRow>
              <WaterfallColumnHeader>Step</WaterfallColumnHeader>
              <WaterfallColumnHeader>
                <WaterfallAxis maxTicks={4} />
              </WaterfallColumnHeader>
            </WaterfallHeaderRow>
            {rows.map((row) => (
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

            <p data-block-muted="">{traceDetails[selected()]}</p>

            <dl data-block-props="">
              {meta().map((entry) => (
                <div key={entry[0]} data-block-prop="">
                  <dt>{entry[0]}</dt>
                  <dd data-block-mono="">{entry[1]}</dd>
                </div>
              ))}
            </dl>

            {selected() === "review" && status() === "waiting" ? (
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
                    data-agent-confirm="Approve the proposed report changes after reviewing them."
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
                    setStatus("waiting")
                    setSelected("review")
                  }}
                >
                  Retry run
                </Button>
              </div>
            ) : null}

            {status() === "complete" ? (
              <div data-block-note="success">
                <p data-block-success="" role="status">
                  Report approved and completed.
                </p>
              </div>
            ) : null}
          </div>
        </aside>
      </div>
    </section>
  )
}
