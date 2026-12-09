export type MetricFormat = "number" | "compact" | "currency" | "percent" | "duration"
export type MetricChartMode = "line" | "bar"
export type MetricPointStatus = "normal" | "success" | "warning" | "danger"
export type MetricDeltaTone = "positive" | "negative" | "neutral"

export type MetricDataPoint = {
  /** Optional stable identifier; falls back to timestamp. */
  id?: string
  /** ISO date or timestamp string. */
  timestamp: string
  /** Human-readable axis and detail label, e.g. "Nov 18". */
  label: string
  /** Observed numeric value. */
  value: number
  /** Optional comparison baseline value for the same slot. */
  baseline?: number
  /** Optional concise annotation shown in the detail bar and table. */
  note?: string
  /** Optional semantic status for anomalies or threshold events. */
  status?: MetricPointStatus
}

export type MetricSeries = {
  id: string
  label: string
  format?: MetricFormat
  prefix?: string
  suffix?: string
  fractionDigits?: number
  /** When false (e.g. latency or error rate), lower values show as favorable. Defaults to true. */
  higherIsBetter?: boolean
  /** Optional reference threshold plotted as a horizontal dashed line. */
  target?: number
  /** Label for the target line, e.g. "SLO 200ms". */
  targetLabel?: string
  /** Chronological data points. */
  points: MetricDataPoint[]
}

export type MetricPeriod = {
  value: string
  label: string
  /** Number of most recent points to display. Omit to show all points. */
  count?: number
}

export type MetricExplorerProps = {
  /** Heading and accessible region name. Defaults to "Metrics". */
  title?: string
  /** Selectable metric series. */
  metrics: MetricSeries[]
  /** Selectable period windows. Defaults to 7D, 14D, and 30D. */
  periods?: MetricPeriod[]
  /** Controlled active metric id. */
  metricId?: string
  /** Initial active metric id when uncontrolled. */
  defaultMetricId?: string
  /** Fires when the active metric changes. */
  onMetricChange?: (metricId: string) => void
  /** Controlled active period value. */
  period?: string
  /** Initial period value when uncontrolled. */
  defaultPeriod?: string
  /** Fires when the period changes. */
  onPeriodChange?: (period: string) => void
  /** Controlled chart visualization mode. */
  chartMode?: MetricChartMode
  /** Initial chart mode. Defaults to "line". */
  defaultChartMode?: MetricChartMode
  /** Fires when the chart mode changes. */
  onChartModeChange?: (mode: MetricChartMode) => void
  /** Initial baseline comparison visibility. Defaults to true when baseline data is present. */
  defaultCompareBaseline?: boolean
  /** Controlled selected data point key (id or timestamp). */
  selectedPointId?: string
  /** Initial selected data point key when uncontrolled. */
  defaultSelectedPointId?: string
  /** Fires when the selected point changes. */
  onSelectedPointChange?: (point: MetricDataPoint, metric: MetricSeries) => void
}

export type MetricDelta = {
  percent: number
  text: string
  tone: MetricDeltaTone
}

export type MetricSummary = {
  latest: MetricDataPoint | null
  first: MetricDataPoint | null
  min: MetricDataPoint | null
  max: MetricDataPoint | null
  average: number
  delta: MetricDelta | null
  hasBaseline: boolean
  targetMet: boolean | null
}

export type PlottedPoint = {
  key: string
  index: number
  x: number
  y: number
  baselineY: number | null
  barX: number
  barY: number
  barWidth: number
  barHeight: number
  point: MetricDataPoint
}

export type YTick = {
  value: number
  label: string
  y: number
}

export type XTick = {
  index: number
  label: string
  x: number
}

export type MetricChartGeometry = {
  width: number
  height: number
  plotLeft: number
  plotRight: number
  plotTop: number
  plotBottom: number
  plotWidth: number
  plotHeight: number
  yMin: number
  yMax: number
  points: PlottedPoint[]
  linePath: string
  areaPath: string
  baselinePath: string
  targetY: number | null
  yTicks: YTick[]
  xTicks: XTick[]
}

export const DEFAULT_METRIC_PERIODS: MetricPeriod[] = [
  { value: "7d", label: "Last 7 days", count: 7 },
  { value: "14d", label: "Last 14 days", count: 14 },
  { value: "30d", label: "Last 30 days", count: 30 },
]

export function metricPointKey(point: MetricDataPoint): string {
  return point.id ?? point.timestamp
}

export function sliceMetricPoints(points: MetricDataPoint[], period?: MetricPeriod): MetricDataPoint[] {
  if (!period?.count || period.count >= points.length) return points
  return points.slice(-Math.max(1, period.count))
}

export function formatMetricValue(value: number, metric: MetricSeries): string {
  const format = metric.format ?? "number"
  const prefix = metric.prefix ?? ""
  const suffix = metric.suffix ?? ""

  if (format === "compact") {
    const abs = Math.abs(value)
    if (abs >= 1_000_000) return `${prefix}${(value / 1_000_000).toFixed(metric.fractionDigits ?? 1)}M${suffix}`
    if (abs >= 1_000) return `${prefix}${(value / 1_000).toFixed(metric.fractionDigits ?? 1)}K${suffix}`
    return `${prefix}${value.toLocaleString("en-US", { maximumFractionDigits: metric.fractionDigits ?? 0 })}${suffix}`
  }

  if (format === "currency") {
    const digits = metric.fractionDigits ?? (Math.abs(value) < 100 ? 2 : 0)
    return `${prefix || "$"}${value.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}${suffix}`
  }

  if (format === "percent") {
    const digits = metric.fractionDigits ?? 2
    return `${prefix}${value.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}${suffix || "%"}`
  }

  if (format === "duration") {
    if (Math.abs(value) >= 1000 && !suffix) {
      return `${prefix}${(value / 1000).toFixed(metric.fractionDigits ?? 2)}s`
    }
    const digits = metric.fractionDigits ?? 0
    return `${prefix}${value.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}${suffix || "ms"}`
  }

  const digits = metric.fractionDigits ?? 0
  return `${prefix}${value.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}${suffix}`
}

export function formatAxisValue(value: number, metric: MetricSeries): string {
  const format = metric.format ?? "number"
  const abs = Math.abs(value)
  if (format === "percent") return `${Number(value.toFixed(metric.fractionDigits ?? 1))}%`
  if (format === "duration") return abs >= 1000 ? `${(value / 1000).toFixed(1)}s` : `${Math.round(value)}ms`
  if (format === "currency") {
    if (abs >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`
    if (abs >= 1_000) return `$${(value / 1_000).toFixed(1)}K`
    return `$${Number(value.toFixed(abs < 10 ? 1 : 0))}`
  }
  if (abs >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`
  if (abs >= 1_000) return `${(value / 1_000).toFixed(1)}K`
  return String(Number(value.toFixed(metric.fractionDigits ?? 0)))
}

export function animatedReadoutProps(
  value: number,
  metric: MetricSeries,
): {
  value: number
  prefix: string | undefined
  suffix: string | undefined
  fractionDigits: number
} {
  const format = metric.format ?? "number"
  if (format === "compact") {
    const abs = Math.abs(value)
    if (abs >= 1_000_000) {
      return {
        value: value / 1_000_000,
        prefix: metric.prefix,
        suffix: `M${metric.suffix ?? ""}`,
        fractionDigits: metric.fractionDigits ?? 1,
      }
    }
    if (abs >= 1_000) {
      return {
        value: value / 1_000,
        prefix: metric.prefix,
        suffix: `K${metric.suffix ?? ""}`,
        fractionDigits: metric.fractionDigits ?? 1,
      }
    }
    return { value, prefix: metric.prefix, suffix: metric.suffix, fractionDigits: metric.fractionDigits ?? 0 }
  }
  if (format === "currency") {
    return {
      value,
      prefix: metric.prefix || "$",
      suffix: metric.suffix,
      fractionDigits: metric.fractionDigits ?? (Math.abs(value) < 100 ? 2 : 0),
    }
  }
  if (format === "percent") {
    return { value, prefix: metric.prefix, suffix: metric.suffix || "%", fractionDigits: metric.fractionDigits ?? 2 }
  }
  if (format === "duration") {
    if (Math.abs(value) >= 1000 && !metric.suffix) {
      return { value: value / 1000, prefix: metric.prefix, suffix: "s", fractionDigits: metric.fractionDigits ?? 2 }
    }
    return { value, prefix: metric.prefix, suffix: metric.suffix || "ms", fractionDigits: metric.fractionDigits ?? 0 }
  }
  return { value, prefix: metric.prefix, suffix: metric.suffix, fractionDigits: metric.fractionDigits ?? 0 }
}

export function computeMetricDelta(
  current: number,
  reference: number | undefined,
  higherIsBetter = true,
): MetricDelta | null {
  if (reference === undefined || reference === 0) return null
  const raw = ((current - reference) / Math.abs(reference)) * 100
  const rounded = Number(raw.toFixed(1))
  if (Math.abs(rounded) < 0.05) {
    return { percent: 0, text: "0%", tone: "neutral" }
  }
  const favorable = higherIsBetter ? rounded > 0 : rounded < 0
  return {
    percent: rounded,
    text: rounded > 0 ? `+${rounded.toFixed(1)}%` : `−${Math.abs(rounded).toFixed(1)}%`,
    tone: favorable ? "positive" : "negative",
  }
}

export function computeMetricSummary(points: MetricDataPoint[], metric: MetricSeries): MetricSummary {
  if (!points.length) {
    return {
      latest: null,
      first: null,
      min: null,
      max: null,
      average: 0,
      delta: null,
      hasBaseline: false,
      targetMet: null,
    }
  }

  let min = points[0]
  let max = points[0]
  let sum = 0
  let hasBaseline = false
  for (const point of points) {
    sum += point.value
    if (point.value < min.value) min = point
    if (point.value > max.value) max = point
    if (point.baseline !== undefined) hasBaseline = true
  }

  const first = points[0]
  const latest = points[points.length - 1]
  const higherIsBetter = metric.higherIsBetter ?? true
  const delta = computeMetricDelta(latest.value, first.value, higherIsBetter)
  const targetMet =
    metric.target === undefined ? null : higherIsBetter ? latest.value >= metric.target : latest.value <= metric.target

  return {
    latest,
    first,
    min,
    max,
    average: sum / points.length,
    delta,
    hasBaseline,
    targetMet,
  }
}

export function buildChartGeometry(
  points: MetricDataPoint[],
  metric: MetricSeries,
  compareBaseline: boolean,
  width = 640,
  height = 216,
  mode: MetricChartMode = "line",
): MetricChartGeometry {
  const plotLeft = 52
  const plotRight = width - 16
  const plotTop = 16
  const plotBottom = height - 28
  const plotWidth = Math.max(1, plotRight - plotLeft)
  const plotHeight = Math.max(1, plotBottom - plotTop)

  if (!points.length) {
    return {
      width,
      height,
      plotLeft,
      plotRight,
      plotTop,
      plotBottom,
      plotWidth,
      plotHeight,
      yMin: 0,
      yMax: 100,
      points: [],
      linePath: "",
      areaPath: "",
      baselinePath: "",
      targetY: null,
      yTicks: [],
      xTicks: [],
    }
  }

  const values: number[] = []
  for (const point of points) {
    values.push(point.value)
    if (compareBaseline && point.baseline !== undefined) values.push(point.baseline)
  }
  if (metric.target !== undefined) values.push(metric.target)

  const rawMin = Math.min(...values)
  const rawMax = Math.max(...values)
  const span = rawMax - rawMin
  const pad = span > 0 ? span * 0.12 : Math.max(1, Math.abs(rawMax) * 0.15)
  const yMin = mode === "bar" && rawMin >= 0 ? 0 : rawMin >= 0 ? Math.max(0, rawMin - pad) : rawMin - pad
  const yMax = mode === "bar" ? Math.max(0, rawMax + pad) : rawMax + pad
  const yRange = Math.max(1e-6, yMax - yMin)

  const toY = (v: number) => plotBottom - ((v - yMin) / yRange) * plotHeight
  const count = points.length
  const slotWidth = plotWidth / count
  const barWidth = Math.max(6, Math.min(28, slotWidth * 0.62))

  const plotted: PlottedPoint[] = points.map((point, index) => {
    const barCenter = plotLeft + (index + 0.5) * slotWidth
    const x =
      mode === "bar" ? barCenter : count === 1 ? plotLeft + plotWidth / 2 : plotLeft + (index / (count - 1)) * plotWidth
    const y = toY(point.value)
    const baselineY = point.baseline !== undefined ? toY(point.baseline) : null
    const barOrigin = mode === "bar" ? toY(0) : plotBottom
    const barHeight = Math.abs(barOrigin - y)
    return {
      key: metricPointKey(point),
      index,
      x: Number(x.toFixed(2)),
      y: Number(y.toFixed(2)),
      baselineY: baselineY !== null ? Number(baselineY.toFixed(2)) : null,
      barX: Number((barCenter - barWidth / 2).toFixed(2)),
      barY: Number(Math.min(barOrigin, y).toFixed(2)),
      barWidth: Number(barWidth.toFixed(2)),
      barHeight: Number(barHeight.toFixed(2)),
      point,
    }
  })

  const linePath = plotted.map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x} ${pt.y}`).join(" ")

  const areaPath =
    plotted.length >= 2
      ? `${linePath} L${plotted[plotted.length - 1].x} ${plotBottom} L${plotted[0].x} ${plotBottom} Z`
      : ""

  const baselineSegments: string[] = []
  let openSegment = false
  for (const pt of plotted) {
    if (pt.baselineY !== null) {
      baselineSegments.push(`${openSegment ? "L" : "M"}${pt.x} ${pt.baselineY}`)
      openSegment = true
    } else {
      openSegment = false
    }
  }
  const baselinePath = baselineSegments.join(" ")

  const targetY = metric.target !== undefined ? Number(toY(metric.target).toFixed(2)) : null

  const midValue = yMin + yRange / 2
  const yTicks: YTick[] = [
    { value: yMax, label: formatAxisValue(yMax, metric), y: plotTop },
    { value: midValue, label: formatAxisValue(midValue, metric), y: Number((plotTop + plotHeight / 2).toFixed(2)) },
    { value: yMin, label: formatAxisValue(yMin, metric), y: plotBottom },
  ]

  const maxTicks = Math.min(count, 5)
  const xTickIndices = new Set<number>()
  if (count === 1) {
    xTickIndices.add(0)
  } else {
    for (let i = 0; i < maxTicks; i++) {
      xTickIndices.add(Math.round((i * (count - 1)) / Math.max(1, maxTicks - 1)))
    }
  }
  const xTicks: XTick[] = Array.from(xTickIndices)
    .sort((a, b) => a - b)
    .map((index) => ({
      index,
      label: plotted[index].point.label,
      x: plotted[index].x,
    }))

  return {
    width,
    height,
    plotLeft,
    plotRight,
    plotTop,
    plotBottom,
    plotWidth,
    plotHeight,
    yMin,
    yMax,
    points: plotted,
    linePath,
    areaPath,
    baselinePath,
    targetY,
    yTicks,
    xTicks,
  }
}

export function findNearestPointIndex(geometry: MetricChartGeometry, svgX: number, mode: MetricChartMode): number {
  if (!geometry.points.length) return -1
  let bestIndex = 0
  let bestDistance = Infinity
  for (const pt of geometry.points) {
    const cx = mode === "bar" ? pt.barX + pt.barWidth / 2 : pt.x
    const distance = Math.abs(cx - svgX)
    if (distance < bestDistance) {
      bestDistance = distance
      bestIndex = pt.index
    }
  }
  return bestIndex
}
