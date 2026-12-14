import { plotSeries, seriesExtent, type SeriesDomain, type SeriesValue } from "@/lib/sodium-plot-series"

export type LinePoint = { label: string; value: SeriesValue; comparison?: SeriesValue }
export type LineChartProps = {
  label: string
  points: readonly LinePoint[]
  comparisonLabel?: string
  area?: boolean
  zeroBased?: boolean
  formatValue?: (value: number) => string
  value?: number
  defaultValue?: number
  onValueChange?: (index: number, point: LinePoint) => void
}

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 })
const full = new Intl.NumberFormat("en-US", { maximumFractionDigits: 3 })

function scaleFor([min, max]: SeriesDomain) {
  const span = max - min
  if (!span || !Number.isFinite(span)) return [min, max] as const
  const power = Math.pow(10, Math.floor(Math.log10(span / 4)))
  const step = power * ([1, 2, 2.5, 5, 10].find((n) => n * power >= span / 4) ?? 10)
  const floor = Math.floor(min / step) * step
  const ceiling = Math.ceil(max / step) * step
  if (!Number.isFinite(ceiling - floor) || floor > min || ceiling < max) return [min, max] as const
  return [floor, ceiling] as const
}

function formatNumber(value: number) {
  return Math.abs(value) >= 1e12 || (value !== 0 && Math.abs(value) < 0.001)
    ? value.toExponential(2)
    : full.format(value)
}

export function lineChartLayout({
  label,
  points,
  comparisonLabel = "Previous",
  zeroBased,
  formatValue,
}: Pick<LineChartProps, "label" | "points" | "comparisonLabel" | "zeroBased" | "formatValue">) {
  const values = points.map((point) => point.value)
  const comparison = points.map((point) => point.comparison)
  const extent = seriesExtent(values, comparison)
  const domain = extent && scaleFor(zeroBased ? [Math.min(0, extent[0]), Math.max(0, extent[1])] : extent)
  const origin = domain && domain[0] <= 0 && domain[1] >= 0 ? 0 : undefined
  const plot = plotSeries(values, { domain, origin })
  const previous = seriesExtent(comparison) && plotSeries(comparison, { domain })
  const length = points.length
  const index = (value?: number) =>
    Number.isFinite(value) ? Math.min(length - 1, Math.max(0, Math.round(value!))) : length - 1
  const format = formatValue ?? formatNumber
  const read = (at: number) => {
    const position = index(at)
    const point = points[position]
    if (!point) return
    const current = plot.point(position)
    const other = previous?.point(position)
    return {
      point,
      x: plot.x(position),
      y: current?.y,
      otherY: other?.y,
      value: current ? format(current.value) : "—",
      comparison: other ? format(other.value) : "—",
    }
  }
  const describe = (at: number) => {
    const reading = read(at)
    if (!reading) return ""
    const current = reading.y === undefined ? "No data" : reading.value
    const other = reading.otherY === undefined ? "No data" : reading.comparison
    return [reading.point.label, label + " " + current, ...(previous ? [comparisonLabel + " " + other] : [])].join(", ")
  }
  const steps = plot.min === plot.max ? [0.5] : [1, 0.75, 0.5, 0.25, 0]
  const ticks = steps.map((fraction) => {
    const n = plot.min * (1 - fraction) + plot.max * fraction
    const value = Number(n.toPrecision(12)) || 0
    return {
      y: (1 - fraction) * 100,
      label: formatValue ? formatValue(value) : Math.abs(value) >= 10000 ? compact.format(value) : formatNumber(value),
    }
  })
  const labels = length === 1 ? [0] : length >= 5 ? [0, Math.floor((length - 1) / 2), length - 1] : [0, length - 1]
  return {
    plot,
    previous,
    index,
    length,
    label,
    comparisonLabel,
    read,
    describe,
    ticks,
    labels: length ? labels.map((i) => ({ label: points[i].label, x: plot.x(i) })) : [],
    empty: !extent,
  }
}

export function linePreview(
  event: { pointerType: string; buttons: number; clientX: number; currentTarget: Element },
  indexAt: (fraction: number) => number,
) {
  if (event.pointerType === "touch" || event.buttons) return
  const { left, width } = event.currentTarget.getBoundingClientRect()
  if (width > 0) return indexAt((event.clientX - left) / width)
}
