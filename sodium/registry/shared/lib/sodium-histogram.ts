import { asDistribution, type Distribution, type DistributionBin } from "@/lib/sodium-distribution"

export type HistogramProps = {
  label: string
  samples: readonly number[] | Distribution
  bins?: number
  unit?: string
  value?: number
  defaultValue?: number
  onValueChange?: (index: number, bin: DistributionBin) => void
  marker?: number
  formatValue?: (value: number) => string
}

const formatCount = new Intl.NumberFormat("en-US")
const formatShare = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 1 })

export function histogramLayout({
  samples,
  bins,
  formatValue,
  unit,
}: Pick<HistogramProps, "samples" | "bins" | "formatValue" | "unit">) {
  const data = asDistribution(samples)
  const buckets = data.bins(Number.isFinite(bins) ? Math.max(2, Math.min(64, bins!)) : 24)
  const peak = Math.max(0, ...buckets.map((bin) => bin.count))
  const step = buckets.length ? buckets[0].end - buckets[0].start : 0
  const precision = step > 0 ? Math.max(0, Math.min(20, 1 - Math.floor(Math.log10(step)))) : 3
  const formatter = new Intl.NumberFormat("en-US", { maximumFractionDigits: precision })
  const format =
    formatValue ??
    ((value: number) =>
      Math.abs(value) >= 1e9 || (value !== 0 && Math.abs(value) < 1e-5)
        ? value.toExponential(3)
        : formatter.format(value))
  const suffix = unit ? " " + unit : ""
  const bars = buckets.map((bin) => {
    const from = format(bin.start)
    const to = format(bin.end)
    const range = (bin.start === bin.end ? from : from + "–" + to) + suffix
    const bounds = bin.start === bin.end ? from : from + (bin.inclusiveEnd ? " through " : " to under ") + to
    const amount = formatCount.format(bin.count) + " / " + formatCount.format(data.count)
    const share = formatShare.format(bin.count / data.count)
    return { bin, range, bounds: bounds + suffix, amount, share, height: bin.count / peak }
  })
  const mode = bars.findIndex((bar) => bar.bin.count === peak)
  const index = (value?: number) =>
    value !== undefined && Number.isFinite(value) ? Math.min(bars.length - 1, Math.max(0, Math.round(value))) : mode
  const describe = (value: number) => {
    const bar = bars[index(value)]
    return bar ? bar.bounds + ", " + bar.bin.count + " of " + data.count + " samples, " + bar.share : ""
  }
  const markerPosition = (value?: number) => {
    const { min, max } = data
    if (
      min === undefined ||
      max === undefined ||
      value === undefined ||
      !Number.isFinite(value) ||
      value < min ||
      value > max
    )
      return
    if (min === max) return 0.5
    return Number.isFinite(max - min) ? (value - min) / (max - min) : (value / 2 - min / 2) / (max / 2 - min / 2)
  }
  return {
    bars,
    index,
    describe,
    markerPosition,
    start: data.min === undefined ? "" : format(data.min) + suffix,
    end: data.max === undefined ? "" : format(data.max) + suffix,
  }
}
