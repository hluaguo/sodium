import type { ComparisonSelection } from "@/lib/sodium-comparison-table"
import { distributionChange, type Percentile } from "@/lib/sodium-distribution-explorer"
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

export type BenchmarkEnvironment = {
  hardware?: string
  os?: string
  runtime?: string
  warmup?: string
  harness?: string
}

export type BenchmarkReportProps = {
  headingLevel?: 1 | 2 | 3
  title?: string
  metrics: readonly BenchmarkMetric[]
  baseline: BenchmarkRelease
  releases: readonly BenchmarkRelease[]
  environment?: BenchmarkEnvironment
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

export function benchmarkRun(results: Results, environment?: BenchmarkEnvironment) {
  if (!results.length) return { samples: "", specs: [] }
  const counts = results.flatMap(({ baseline, release }) => [baseline.count, release.count])
  const min = Math.min(...counts)
  const max = Math.max(...counts)
  const size = min === max ? String(min) : `${min}–${max}`
  const samples = `${size} ${size === "1" ? "run" : "runs"}/metric`
  const specs = [
    { label: "Hardware", value: environment?.hardware },
    { label: "OS", value: environment?.os },
    { label: "Runtime", value: environment?.runtime },
    { label: "Sample size", value: samples },
    { label: "Warmup", value: environment?.warmup },
    { label: "Harness", value: environment?.harness },
  ].filter((spec) => spec.value)
  return { samples, specs: specs.length > 1 ? specs : [] }
}

function reading(row: Results[number], percentile: number) {
  const original = row.baseline.percentile(percentile)
  const value = row.release.percentile(percentile)
  const change = distributionChange(value, original, row.metric.better)
  return {
    percentile,
    original,
    value,
    change,
    values: { baseline: row.format(original), release: row.format(value) },
    magnitude: Math.max(Math.abs(original ?? 0), Math.abs(value ?? 0)),
  }
}

function bars(point: ReturnType<typeof reading>, maximum: number) {
  const scale = (value?: number) => `scaleX(${Math.abs(value ?? 0) / (maximum || 1)})`
  return { baseline: scale(point.original), release: scale(point.value) }
}

const gainFormat = new Intl.NumberFormat("en-US", {
  style: "percent",
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
})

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
  const rows = results.map((row) => {
    const point = reading(row, percentile)
    const { value, original, change } = point
    const unit = row.metric.unit ? " " + row.metric.unit : ""
    const gain =
      change && row.metric.better && value !== undefined && original !== undefined
        ? ((value - original) / Math.abs(original)) * (row.metric.better === "higher" ? 1 : -1)
        : undefined
    return {
      ...row.metric,
      values: point.values,
      value,
      change,
      description: `P${percentile} ${release.label} ${point.values.release}${unit}, ${baseline.label} ${point.values.baseline}${unit}`,
      bars: bars(point, point.magnitude),
      gain,
      shift: gain === undefined ? "—" : gainFormat.format(gain),
    }
  })
  const scored = rows.filter((row) => row.gain !== undefined)
  const improved = scored.filter((row) => row.change?.tone === "success").length
  const regressed = scored.filter((row) => row.change?.tone === "danger").length
  const extent = Math.max(0, ...scored.map((row) => Math.abs(row.gain ?? 0))) || 1
  return {
    columns,
    rows: rows.map((row) => ({ ...row, transform: `scaleX(${(row.gain ?? 0) / extent})` })),
    summary: scored.length
      ? ({
          status: improved > regressed ? "success" : regressed > improved ? "error" : "idle",
          label: `${improved} of ${scored.length} improved`,
        } as const)
      : undefined,
  }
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
  const points = [50, 90, 95, 99].map((p) => reading(row, p))
  const maximum = Math.max(...points.map((point) => point.magnitude))
  return {
    quantiles: points.map((point) => ({ ...point, bars: bars(point, maximum) })),
    title: row.metric.label + " · " + (original ? baseline.label : release.label),
    samples: original ? row.baseline : row.release,
    baseline: { label: original ? release.label : baseline.label, samples: original ? row.release : row.baseline },
    unit: row.metric.unit,
    fractionDigits: row.metric.fractionDigits,
    better: row.metric.better,
  }
}

export function trackBenchmark(
  event: Pick<PointerEvent, "pointerType" | "clientX" | "clientY"> & { currentTarget: HTMLElement },
) {
  const target = event.currentTarget
  if (
    event.pointerType === "touch" ||
    target.ownerDocument.defaultView?.matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return
  const { left, top, width, height } = target.getBoundingClientRect()
  const axis = (offset: number, size: number) => String(Math.max(-1, Math.min(1, (2 * offset) / Math.max(size, 1) - 1)))
  target.style.setProperty("--_report-x", axis(event.clientX - left, width))
  target.style.setProperty("--_report-y", axis(event.clientY - top, height))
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
