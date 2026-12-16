import { Dynamic } from "@solidjs/web"
import { createMemo, createSignal, For, Show } from "solid-js"
import {
  benchmarkCsv,
  benchmarkDetail,
  benchmarkResults,
  benchmarkRun,
  benchmarkTable,
  trackBenchmark,
  type BenchmarkReportProps,
} from "@/lib/sodium-benchmark-report"
import { downloadText } from "@/lib/sodium-download-text"
import { AnimatedNumber } from "./animated-number"
import { Button } from "./button"
import { ComparisonTable, type ComparisonSelection } from "./comparison-table"
import { DistributionExplorer, type Percentile } from "./distribution-explorer"
import { Select, SelectContent, SelectItem, SelectTrigger } from "./select"
import { StatusIndicator } from "./status-indicator"
import { Toggle } from "./toggle"
import "./benchmark-report.css"

export type {
  BenchmarkEnvironment,
  BenchmarkMetric,
  BenchmarkRelease,
  BenchmarkReportProps,
} from "@/lib/sodium-benchmark-report"

function BenchmarkBars(props: { bars: { baseline: string; release: string }; baseline?: string; release?: string }) {
  return (
    <span data-sd-benchmark-bars="" aria-hidden="true">
      <Show when={props.baseline}>
        <span>{props.baseline}</span>
      </Show>
      <span data-sd-benchmark-track="">
        <span style={{ transform: props.bars.baseline }} />
      </span>
      <Show when={props.release}>
        <span>{props.release}</span>
      </Show>
      <span data-sd-benchmark-track="">
        <span style={{ transform: props.bars.release }} />
      </span>
    </span>
  )
}

export function BenchmarkReport(props: BenchmarkReportProps) {
  const [localRelease, setRelease] = createSignal(() => props.defaultRelease)
  const [localPercentile, setPercentile] = createSignal<Percentile>(() => props.defaultPercentile ?? 50)
  const [localSelection, setSelection] = createSignal<ComparisonSelection | null | undefined>(
    () => props.defaultSelection,
  )
  const release = createMemo(
    () => props.releases.find((item) => item.id === (props.release ?? localRelease())) ?? props.releases[0],
  )
  const items = createMemo(() => props.releases.map((item) => ({ value: item.id, label: item.label })))
  const percentile = () => props.percentile ?? localPercentile()
  const results = createMemo(() => (release() ? benchmarkResults(props.metrics, props.baseline, release()) : []))
  const run = createMemo(() => benchmarkRun(results(), props.environment))
  const table = createMemo(() => release() && benchmarkTable(results(), props.baseline, release(), percentile()))
  const selection = createMemo(() =>
    props.selection !== undefined
      ? props.selection
      : localSelection() === undefined
        ? { row: props.metrics[0]?.id, column: "release" }
        : localSelection(),
  )
  const detail = createMemo(() => benchmarkDetail(results(), props.baseline, release(), selection()))

  function select(next: ComparisonSelection | null) {
    if (props.selection === undefined) setSelection(next)
    props.onSelectionChange?.(next)
  }

  function exportResults() {
    const csv = benchmarkCsv(results(), props.baseline, release(), percentile())
    if (props.onExport) props.onExport(csv)
    else downloadText("benchmarks-p" + percentile() + ".csv", csv, "text/csv")
  }

  return (
    <div data-slot="benchmark-report">
      <div data-sd-benchmark-page="">
        <header data-slot="benchmark-report-header">
          <div data-sd-benchmark-heading="">
            <Dynamic component={`h${props.headingLevel ?? 1}` as const} data-slot="benchmark-report-title">
              {props.title ?? "Benchmarks"}
            </Dynamic>
            <Show when={table()?.summary}>
              {(summary) => <StatusIndicator status={summary().status} label={summary().label} />}
            </Show>
          </div>
          <Show when={release() && props.metrics.length}>
            <div data-sd-benchmark-actions="">
              <Show when={items().length > 1 && (props.release === undefined || props.onReleaseChange)}>
                <div data-sd-benchmark-select="">
                  <Select
                    items={items()}
                    value={release().id}
                    onValueChange={(value) => {
                      if (typeof value !== "string" || value === release().id) return
                      if (props.release === undefined) setRelease(value)
                      props.onReleaseChange?.(value)
                    }}
                  >
                    <SelectTrigger aria-label="Release" />
                    <SelectContent>
                      <For each={items()}>{(item) => <SelectItem value={item.value}>{item.label}</SelectItem>}</For>
                    </SelectContent>
                  </Select>
                </div>
              </Show>
              <Button onClick={exportResults}>
                <svg
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path d="M8 2v8m-3-3 3 3 3-3M2 10v3a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-3" />
                </svg>
                Export CSV
              </Button>
            </div>
            <div data-sd-benchmark-meta="">
              <span>Baseline {props.baseline.label}</span>
              <span>n = {run().samples}</span>
              <Show when={props.environment?.hardware}>
                <span>{props.environment?.hardware}</span>
              </Show>
              <Show when={props.environment?.runtime}>
                <span>{props.environment?.runtime}</span>
              </Show>
            </div>
          </Show>
        </header>
        <Show when={detail()} fallback={<p data-sd-benchmark-empty="">No benchmark results.</p>}>
          {(current) => (
            <>
              <div data-slot="benchmark-report-scores" role="group" aria-label={`P${percentile()} release metrics`}>
                <For each={table().rows} keyed={(row) => row.id}>
                  {(row) => (
                    <Toggle
                      aria-label={row().label + " score"}
                      aria-description={row().description}
                      pressed={selection()?.row === row().id && selection()?.column === "release"}
                      onPressedChange={(pressed) => select(pressed ? { row: row().id, column: "release" } : null)}
                      onPointerMove={trackBenchmark}
                    >
                      <span data-sd-benchmark-face="">
                        <span data-sd-benchmark-metric="">
                          {row().label}
                          <span>P{percentile()}</span>
                        </span>
                        <span data-sd-benchmark-reading="">
                          <Show when={row().value !== undefined} fallback="—">
                            <AnimatedNumber
                              value={row().value!}
                              fractionDigits={row().fractionDigits}
                              label={row().label + " P" + percentile()}
                            />
                            <Show when={row().unit}>
                              <span data-sd-benchmark-unit="">{row().unit}</span>
                            </Show>
                          </Show>
                          <Show when={row().change}>
                            {(change) => (
                              <span data-sd-benchmark-delta="" data-tone={change().tone}>
                                {change().text}
                              </span>
                            )}
                          </Show>
                        </span>
                        <BenchmarkBars bars={row().bars} baseline={props.baseline.label} release={release().label} />
                      </span>
                    </Toggle>
                  )}
                </For>
              </div>
              <div data-sd-benchmark-analysis="">
                <div data-sd-benchmark-column="">
                  <DistributionExplorer
                    {...current()}
                    bins={40}
                    percentile={percentile()}
                    onPercentileChange={
                      props.percentile !== undefined && !props.onPercentileChange
                        ? undefined
                        : (next) => {
                            if (props.percentile === undefined) setPercentile(next)
                            props.onPercentileChange?.(next)
                          }
                    }
                  />
                  <table data-slot="benchmark-report-quantiles" aria-label={current().title + " quantiles"}>
                    <thead>
                      <tr>
                        <th scope="col">
                          Tail profile <span>{current().unit}</span>
                        </th>
                        <th scope="col">{props.baseline.label}</th>
                        <th scope="col">{release().label}</th>
                        <th scope="col">Change</th>
                      </tr>
                    </thead>
                    <tbody>
                      <For each={current().quantiles} keyed={(point) => point.percentile}>
                        {(point) => (
                          <tr data-current={point().percentile === percentile() ? "" : undefined}>
                            <th scope="row">
                              <span data-sd-benchmark-quantile="">
                                P{point().percentile}
                                <BenchmarkBars bars={point().bars} />
                              </span>
                            </th>
                            <td>{point().values.baseline}</td>
                            <td>{point().values.release}</td>
                            <td data-tone={point().change?.tone}>{point().change?.text ?? "—"}</td>
                          </tr>
                        )}
                      </For>
                    </tbody>
                  </table>
                </div>
                <div data-sd-benchmark-column="">
                  <ComparisonTable
                    title={`P${percentile()} by metric`}
                    rows={table().rows}
                    columns={table().columns}
                    value={selection()}
                    onValueChange={select}
                  />
                  <table
                    data-slot="benchmark-report-shift"
                    aria-label={`Performance change vs ${props.baseline.label}`}
                  >
                    <thead>
                      <tr>
                        <th scope="col">Relative shift</th>
                        <th scope="col">
                          <span data-sd-benchmark-axis="">
                            <span>Loss</span>
                            <span>Gain</span>
                          </span>
                        </th>
                        <th scope="col">P{percentile()}</th>
                      </tr>
                    </thead>
                    <tbody>
                      <For each={table().rows} keyed={(row) => row.id}>
                        {(row) => (
                          <tr data-tone={row().change?.tone}>
                            <th scope="row">{row().label}</th>
                            <td>
                              <span data-sd-benchmark-shift="" aria-hidden="true">
                                <span style={{ transform: row().transform }} />
                              </span>
                            </td>
                            <td>{row().shift}</td>
                          </tr>
                        )}
                      </For>
                    </tbody>
                  </table>
                </div>
              </div>
              <Show when={release().findings?.length || run().specs.length}>
                <footer data-sd-benchmark-footer="">
                  <Show when={release().findings?.length}>
                    <section data-slot="benchmark-report-findings">
                      <Dynamic
                        component={props.headingLevel === 3 ? "h4" : props.headingLevel === 2 ? "h3" : "h2"}
                        data-slot="benchmark-report-heading"
                      >
                        Findings
                      </Dynamic>
                      <ol>
                        <For each={release().findings} keyed={false}>
                          {(finding) => <li>{finding()}</li>}
                        </For>
                      </ol>
                    </section>
                  </Show>
                  <Show when={run().specs.length}>
                    <table data-slot="benchmark-report-environment">
                      <caption>Environment &amp; methodology</caption>
                      <tbody>
                        <For each={run().specs} keyed={(spec) => spec.label}>
                          {(spec) => (
                            <tr>
                              <th scope="row">{spec().label}</th>
                              <td>{spec().value}</td>
                            </tr>
                          )}
                        </For>
                      </tbody>
                    </table>
                  </Show>
                </footer>
              </Show>
            </>
          )}
        </Show>
      </div>
    </div>
  )
}
