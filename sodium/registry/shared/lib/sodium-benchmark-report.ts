import type { ComparisonSelection } from "@/lib/sodium-comparison-table"
import type { Percentile } from "@/lib/sodium-distribution-explorer"
import { asDistribution, type Distribution } from "@/lib/sodium-distribution"
import { toCsv } from "@/lib/sodium-csv"

export type BenchmarkMetric = {
  id: string
  label: string
  unit?: string
  fractionDigits?: number
  better?: "higher" | "lower"
}

export type BenchmarkRelease = {
  id: string
  label: string
  samples: Readonly<Record<string, readonly number[] | Distribution | undefined>>
  findings?: readonly string[]
}

export type BenchmarkReportProps = {
  headingLevel?: 1 | 2 | 3
  title?: string
  metrics: readonly BenchmarkMetric[]
  baseline: BenchmarkRelease
  releases: readonly BenchmarkRelease[]
  release?: string
  defaultRelease?: string
  onReleaseChange?: (id: string) => void
  percentile?: Percentile
  defaultPercentile?: Percentile
  onPercentileChange?: (percentile: Percentile) => void
  selection?: ComparisonSelection | null
  defaultSelection?: ComparisonSelection
  onSelectionChange?: (selection: ComparisonSelection | null) => void
  onExport?: (csv: string) => void
}

export function benchmarkResults(
  metrics: readonly BenchmarkMetric[],
  baseline: BenchmarkRelease,
  release: BenchmarkRelease,
) {
  return metrics.map((metric) => {
    const digits = Math.min(6, Math.max(0, Math.trunc(metric.fractionDigits ?? 0) || 0))
    const formatter = new Intl.NumberFormat("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })
    return {
      metric,
      baseline: asDistribution(baseline.samples[metric.id] ?? []),
      release: asDistribution(release.samples[metric.id] ?? []),
      format: (value?: number) => (value === undefined ? "—" : formatter.format(value)),
    }
  })
}

type Results = ReturnType<typeof benchmarkResults>

export function benchmarkTable(
  results: Results,
  baseline: BenchmarkRelease,
  release: BenchmarkRelease,
  percentile: Percentile,
) {
  const columns = [
    { id: "baseline", label: baseline.label },
    { id: "release", label: release.label },
  ]
  const rows = results.map(({ metric, baseline, release, format }) => ({
    id: metric.id,
    label: metric.label,
    unit: metric.unit,
    values: { baseline: format(baseline.percentile(percentile)), release: format(release.percentile(percentile)) },
  }))
  return { columns, rows }
}

export function benchmarkDetail(
  results: Results,
  baseline: BenchmarkRelease,
  release: BenchmarkRelease,
  selection?: ComparisonSelection | null,
) {
  const row = results.find(({ metric }) => metric.id === selection?.row) ?? results[0]
  if (!row) return
  const original = selection?.column === "baseline"
  return {
    title: row.metric.label + " · " + (original ? baseline.label : release.label),
    samples: original ? row.baseline : row.release,
    baseline: { label: original ? release.label : baseline.label, samples: original ? row.release : row.baseline },
    unit: row.metric.unit,
    fractionDigits: row.metric.fractionDigits,
    better: row.metric.better,
  }
}

export function benchmarkCsv(
  results: Results,
  baseline: BenchmarkRelease,
  release: BenchmarkRelease,
  percentile: Percentile,
) {
  return toCsv([
    ["metric", "unit", "percentile", baseline.label, release.label],
    ...results.map((row) => [
      row.metric.label,
      row.metric.unit ?? "",
      "P" + percentile,
      row.baseline.percentile(percentile) ?? "",
      row.release.percentile(percentile) ?? "",
    ]),
  ])
}
