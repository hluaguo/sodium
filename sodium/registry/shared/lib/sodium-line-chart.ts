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
  const fallback = { domain: [min, max] as const, intervals: span ? 4 : 0 }
  if (!span || !Number.isFinite(span)) return fallback
  const power = Math.pow(10, Math.floor(Math.log10(span / 4)))
  const step = power * ([1, 2, 2.5, 5, 10].find((n) => n * power >= span / 5) ?? 10)
  const floor = Math.floor(min / step) * step
  const ceiling = Math.ceil(max / step) * step
  const intervals = Math.round((ceiling - floor) / step)
  if (!Number.isFinite(ceiling - floor) || floor > min || ceiling < max || !intervals || intervals > 6) return fallback
  return { domain: [floor, ceiling] as const, intervals }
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
  const scale = scaleFor(zeroBased && extent ? [Math.min(0, extent[0]), Math.max(0, extent[1])] : (extent ?? [0, 0]))
  const { domain, intervals } = scale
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
  const steps = Array.from({ length: intervals + 1 }, (_, i) => {
    const fraction = intervals ? i / intervals : 0.5
    const n = plot.min * fraction + plot.max * (1 - fraction)
    const nearZero = Math.abs(n) < Math.max(Math.abs(plot.max), Math.abs(plot.min)) * Number.EPSILON
    return { y: fraction * 100, value: nearZero ? 0 : Number(n.toPrecision(14)) }
  })
  const compactLabels = steps.map(({ value }) =>
    Math.abs(value) >= 10000 ? compact.format(value) : formatNumber(value),
  )
  const repeated = new Set(compactLabels).size !== steps.length
  const ticks = steps.map(({ value, y }, i) => {
    return {
      y,
      label: formatValue ? formatValue(value) : repeated ? String(value) : compactLabels[i],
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
