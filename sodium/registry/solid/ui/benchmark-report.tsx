import { Dynamic } from "@solidjs/web"
import { createMemo, createSignal, For, Show } from "solid-js"
import {
  benchmarkCsv,
  benchmarkDetail,
  benchmarkResults,
  benchmarkTable,
  type BenchmarkReportProps,
} from "@/lib/sodium-benchmark-report"
import { downloadText } from "@/lib/sodium-download-text"
import { Button } from "./button"
import { ComparisonTable, type ComparisonSelection } from "./comparison-table"
import { DistributionExplorer, type Percentile } from "./distribution-explorer"
import { Select, SelectContent, SelectItem, SelectTrigger } from "./select"
import "./benchmark-report.css"

export type { BenchmarkMetric, BenchmarkRelease, BenchmarkReportProps } from "@/lib/sodium-benchmark-report"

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
  const table = createMemo(() => release() && benchmarkTable(results(), props.baseline, release(), percentile()))
  const selection = createMemo(() =>
    props.selection !== undefined
      ? props.selection
      : localSelection() === undefined
        ? { row: props.metrics[0]?.id, column: "release" }
        : localSelection(),
  )
  const detail = createMemo(() => benchmarkDetail(results(), props.baseline, release(), selection()))

  function exportResults() {
    const csv = benchmarkCsv(results(), props.baseline, release(), percentile())
    if (props.onExport) props.onExport(csv)
    else downloadText("benchmarks-p" + percentile() + ".csv", csv, "text/csv")
  }

  return (
    <div data-slot="benchmark-report">
      <div data-sd-benchmark-page="">
        <header data-slot="benchmark-report-header">
          <Dynamic component={`h${props.headingLevel ?? 1}` as const} data-slot="benchmark-report-title">
            {props.title ?? "Benchmarks"}
          </Dynamic>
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
              <Button variant="outline" onClick={exportResults}>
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
          </Show>
        </header>
        <Show when={detail()} fallback={<p data-sd-benchmark-empty="">No benchmark results.</p>}>
          {(current) => (
            <>
              <DistributionExplorer
                {...current()}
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
              <ComparisonTable
                title={`P${percentile()} by metric`}
                rows={table().rows}
                columns={table().columns}
                value={selection()}
                onValueChange={(next) => {
                  if (props.selection === undefined) setSelection(next)
                  props.onSelectionChange?.(next)
                }}
              />
              <Show when={release().findings?.length}>
                <section data-slot="benchmark-report-findings">
                  <Dynamic
                    component={props.headingLevel === 3 ? "h4" : props.headingLevel === 2 ? "h3" : "h2"}
                    data-slot="benchmark-report-heading"
                  >
                    Findings
                  </Dynamic>
                  <ul>
                    <For each={release().findings}>{(finding) => <li>{finding}</li>}</For>
                  </ul>
                </section>
              </Show>
            </>
          )}
        </Show>
      </div>
    </div>
  )
}
