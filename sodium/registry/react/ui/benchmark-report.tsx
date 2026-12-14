"use client"
import { useMemo, useState } from "react"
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

  function exportResults() {
    const csv = benchmarkCsv(results, props.baseline, release, percentile)
    if (props.onExport) props.onExport(csv)
    else downloadText("benchmarks-p" + percentile + ".csv", csv, "text/csv")
  }

  return (
    <div data-slot="benchmark-report">
      <div data-sd-benchmark-page="">
        <header data-slot="benchmark-report-header">
          <Heading data-slot="benchmark-report-title">{props.title ?? "Benchmarks"}</Heading>
          {release && props.metrics.length > 0 && (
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
              <Button variant="outline" onClick={exportResults}>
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
          )}
        </header>
        {detail ? (
          <>
            <DistributionExplorer
              {...detail}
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
            <ComparisonTable
              title={`P${percentile} by metric`}
              rows={table.rows}
              columns={table.columns}
              value={selection}
              onValueChange={(next) => {
                if (props.selection === undefined) setSelection(next)
                props.onSelectionChange?.(next)
              }}
            />
            {!!release.findings?.length && (
              <section data-slot="benchmark-report-findings">
                <SectionHeading data-slot="benchmark-report-heading">Findings</SectionHeading>
                <ul>
                  {release.findings.map((finding, i) => (
                    <li key={i}>{finding}</li>
                  ))}
                </ul>
              </section>
            )}
          </>
        ) : (
          <p data-sd-benchmark-empty="">No benchmark results.</p>
        )}
      </div>
    </div>
  )
}
