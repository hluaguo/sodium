"use client"
import { useMemo, useState } from "react"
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
      {props.baseline && <span>{props.baseline}</span>}
      <span data-sd-benchmark-track="">
        <span style={{ transform: props.bars.baseline }} />
      </span>
      {props.release && <span>{props.release}</span>}
      <span data-sd-benchmark-track="">
        <span style={{ transform: props.bars.release }} />
      </span>
    </span>
  )
}

export function BenchmarkReport(props: BenchmarkReportProps) {
  const Heading = `h${props.headingLevel ?? 1}` as const
  const SectionHeading = props.headingLevel === 3 ? "h4" : props.headingLevel === 2 ? "h3" : "h2"
  const [localRelease, setRelease] = useState(props.defaultRelease)
  const [localPercentile, setPercentile] = useState<Percentile>(props.defaultPercentile ?? 50)
  const [localSelection, setSelection] = useState<ComparisonSelection | null | undefined>(props.defaultSelection)
  const release = props.releases.find((item) => item.id === (props.release ?? localRelease)) ?? props.releases[0]
  const items = useMemo(() => props.releases.map((item) => ({ value: item.id, label: item.label })), [props.releases])
  const percentile = props.percentile ?? localPercentile
  const results = useMemo(
    () => (release ? benchmarkResults(props.metrics, props.baseline, release) : []),
    [props.metrics, props.baseline, release],
  )
  const run = useMemo(() => benchmarkRun(results, props.environment), [results, props.environment])
  const table = useMemo(
    () => release && benchmarkTable(results, props.baseline, release, percentile),
    [results, props.baseline, release, percentile],
  )
  const selection =
    props.selection !== undefined
      ? props.selection
      : localSelection === undefined
        ? { row: props.metrics[0]?.id, column: "release" }
        : localSelection
  const detail = benchmarkDetail(results, props.baseline, release, selection)

  function select(next: ComparisonSelection | null) {
    if (props.selection === undefined) setSelection(next)
    props.onSelectionChange?.(next)
  }

  function exportResults() {
    const csv = benchmarkCsv(results, props.baseline, release, percentile)
    if (props.onExport) props.onExport(csv)
    else downloadText("benchmarks-p" + percentile + ".csv", csv, "text/csv")
  }

  return (
    <div data-slot="benchmark-report">
      <div data-sd-benchmark-page="">
        <header data-slot="benchmark-report-header">
          <div data-sd-benchmark-heading="">
            <Heading data-slot="benchmark-report-title">{props.title ?? "Benchmarks"}</Heading>
            {table?.summary && <StatusIndicator status={table.summary.status} label={table.summary.label} />}
          </div>
          {release && props.metrics.length > 0 && (
            <>
              <div data-sd-benchmark-actions="">
                {items.length > 1 && (props.release === undefined || props.onReleaseChange) && (
                  <div data-sd-benchmark-select="">
                    <Select
                      items={items}
                      value={release.id}
                      onValueChange={(value) => {
                        if (typeof value !== "string" || value === release.id) return
                        if (props.release === undefined) setRelease(value)
                        props.onReleaseChange?.(value)
                      }}
                    >
                      <SelectTrigger aria-label="Release" />
                      <SelectContent>
                        {items.map((item) => (
                          <SelectItem key={item.value} value={item.value}>
                            {item.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
                <Button onClick={exportResults}>
                  <svg
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M8 2v8m-3-3 3 3 3-3M2 10v3a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-3" />
                  </svg>
                  Export CSV
                </Button>
              </div>
              <div data-sd-benchmark-meta="">
                <span>Baseline {props.baseline.label}</span>
                <span>n = {run.samples}</span>
                {props.environment?.hardware && <span>{props.environment?.hardware}</span>}
                {props.environment?.runtime && <span>{props.environment?.runtime}</span>}
              </div>
            </>
          )}
        </header>
        {detail ? (
          <>
            <div data-slot="benchmark-report-scores" role="group" aria-label={`P${percentile} release metrics`}>
              {table.rows.map((row) => (
                <Toggle
                  key={row.id}
                  aria-label={row.label + " score"}
                  aria-description={row.description}
                  pressed={selection?.row === row.id && selection?.column === "release"}
                  onPressedChange={(pressed) => select(pressed ? { row: row.id, column: "release" } : null)}
                  onPointerMove={trackBenchmark}
                >
                  <span data-sd-benchmark-face="">
                    <span data-sd-benchmark-metric="">
                      {row.label}
                      <span>P{percentile}</span>
                    </span>
                    <span data-sd-benchmark-reading="">
                      {row.value !== undefined ? (
                        <>
                          <AnimatedNumber
                            value={row.value}
                            fractionDigits={row.fractionDigits}
                            label={row.label + " P" + percentile}
                          />
                          {row.unit && <span data-sd-benchmark-unit="">{row.unit}</span>}
                        </>
                      ) : (
                        "—"
                      )}
                      {row.change && (
                        <span data-sd-benchmark-delta="" data-tone={row.change.tone}>
                          {row.change.text}
                        </span>
                      )}
                    </span>
                    <BenchmarkBars bars={row.bars} baseline={props.baseline.label} release={release.label} />
                  </span>
                </Toggle>
              ))}
            </div>
            <div data-sd-benchmark-analysis="">
              <div data-sd-benchmark-column="">
                <DistributionExplorer
                  {...detail}
                  bins={40}
                  percentile={percentile}
                  onPercentileChange={
                    props.percentile !== undefined && !props.onPercentileChange
                      ? undefined
                      : (next) => {
                          if (props.percentile === undefined) setPercentile(next)
                          props.onPercentileChange?.(next)
                        }
                  }
                />
                <table data-slot="benchmark-report-quantiles" aria-label={detail.title + " quantiles"}>
                  <thead>
                    <tr>
                      <th scope="col">
                        Tail profile <span>{detail.unit}</span>
                      </th>
                      <th scope="col">{props.baseline.label}</th>
                      <th scope="col">{release.label}</th>
                      <th scope="col">Change</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detail.quantiles.map((point) => (
                      <tr key={point.percentile} data-current={point.percentile === percentile ? "" : undefined}>
                        <th scope="row">
                          <span data-sd-benchmark-quantile="">
                            P{point.percentile}
                            <BenchmarkBars bars={point.bars} />
                          </span>
                        </th>
                        <td>{point.values.baseline}</td>
                        <td>{point.values.release}</td>
                        <td data-tone={point.change?.tone}>{point.change?.text ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div data-sd-benchmark-column="">
                <ComparisonTable
                  title={`P${percentile} by metric`}
                  rows={table.rows}
                  columns={table.columns}
                  value={selection}
                  onValueChange={select}
                />
                <table data-slot="benchmark-report-shift" aria-label={`Performance change vs ${props.baseline.label}`}>
                  <thead>
                    <tr>
                      <th scope="col">Relative shift</th>
                      <th scope="col">
                        <span data-sd-benchmark-axis="">
                          <span>Loss</span>
                          <span>Gain</span>
                        </span>
                      </th>
                      <th scope="col">P{percentile}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {table.rows.map((row) => (
                      <tr key={row.id} data-tone={row.change?.tone}>
                        <th scope="row">{row.label}</th>
                        <td>
                          <span data-sd-benchmark-shift="" aria-hidden="true">
                            <span style={{ transform: row.transform }} />
                          </span>
                        </td>
                        <td>{row.shift}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            {!!(release.findings?.length || run.specs.length) && (
              <footer data-sd-benchmark-footer="">
                {!!release.findings?.length && (
                  <section data-slot="benchmark-report-findings">
                    <SectionHeading data-slot="benchmark-report-heading">Findings</SectionHeading>
                    <ol>
                      {release.findings.map((finding, i) => (
                        <li key={i}>{finding}</li>
                      ))}
                    </ol>
                  </section>
                )}
                {!!run.specs.length && (
                  <table data-slot="benchmark-report-environment">
                    <caption>Environment &amp; methodology</caption>
                    <tbody>
                      {run.specs.map((spec) => (
                        <tr key={spec.label}>
                          <th scope="row">{spec.label}</th>
                          <td>{spec.value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </footer>
            )}
          </>
        ) : (
          <p data-sd-benchmark-empty="">No benchmark results.</p>
        )}
      </div>
    </div>
  )
}
