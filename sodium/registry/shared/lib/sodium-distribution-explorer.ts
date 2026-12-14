import type { Distribution } from "@/lib/sodium-distribution"

export const percentiles = [50, 95, 99] as const
export type Percentile = (typeof percentiles)[number]
export type DistributionExplorerProps = {
  title: string
  samples: readonly number[] | Distribution
  unit?: string
  fractionDigits?: number
  bins?: number
  baseline?: { label: string; samples: readonly number[] | Distribution }
  better?: "higher" | "lower"
  percentile?: Percentile
  defaultPercentile?: Percentile
  onPercentileChange?: (percentile: Percentile) => void
}

const formatDelta = new Intl.NumberFormat("en-US", {
  style: "percent",
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
})

export function distributionChange(value?: number, baseline?: number, better?: "higher" | "lower") {
  if (value === undefined || baseline === undefined || baseline === 0) return
  const delta = (value - baseline) / Math.abs(baseline)
  if (!Number.isFinite(delta)) return
  const text = formatDelta.format(delta)
  const improved = better === "higher" ? delta > 0 : delta < 0
  const tone = !better || text === "0%" ? "neutral" : improved ? "success" : "danger"
  return { text, tone }
}
