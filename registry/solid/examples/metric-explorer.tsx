import { MetricExplorer, type MetricSeries } from "@/components/ui/metric-explorer"

const DATES = Array.from({ length: 30 }, (_, i) => {
  const day = i + 1
  return {
    timestamp: `2026-11-${String(day).padStart(2, "0")}`,
    label: `Nov ${day}`,
  }
})

const REQUEST_VALUES = [
  41200, 42800, 43500, 44100, 43900, 41800, 42400, 45600, 46900, 47400,
  48100, 47600, 45900, 46300, 49200, 50400, 51800, 52600, 50100, 48900,
  51200, 53400, 54800, 55900, 55200, 53100, 54400, 56700, 57900, 59400,
]

const LATENCY_VALUES = [
  214, 208, 205, 199, 203, 196, 192, 189, 194, 186,
  182, 184, 179, 176, 181, 175, 172, 169, 224, 198,
  174, 158, 154, 151, 155, 149, 147, 145, 148, 142,
]

const ERROR_VALUES = [
  0.34, 0.31, 0.29, 0.32, 0.28, 0.26, 0.25, 0.27, 0.3, 0.26,
  0.24, 0.23, 0.25, 0.22, 0.24, 0.21, 0.2, 0.22, 0.64, 0.38,
  0.24, 0.19, 0.18, 0.17, 0.19, 0.16, 0.15, 0.16, 0.14, 0.13,
]

const metrics: MetricSeries[] = [
  {
    id: "requests",
    label: "Requests",
    format: "compact",
    fractionDigits: 1,
    higherIsBetter: true,
    points: DATES.map((d, i) => ({
      ...d,
      value: REQUEST_VALUES[i],
      baseline: Math.round(REQUEST_VALUES[i] * 0.91),
      note:
        i === 18
          ? "Traffic shifted to secondary edge region."
          : i === 29
            ? "Sustained peak with zero throttling."
            : undefined,
      status: i === 29 ? "success" : undefined,
    })),
  },
  {
    id: "latency",
    label: "P95 latency",
    format: "duration",
    higherIsBetter: false,
    target: 180,
    targetLabel: "SLO 180ms",
    points: DATES.map((d, i) => ({
      ...d,
      value: LATENCY_VALUES[i],
      baseline: LATENCY_VALUES[i] + (i >= 21 ? 26 : 12),
      note:
        i === 18
          ? "Regional cache cold start increased tail latency."
          : i === 21
            ? "Connection pooling rolled out across edge nodes."
            : undefined,
      status: i === 18 ? "warning" : i === 21 ? "success" : undefined,
    })),
  },
  {
    id: "errors",
    label: "Error rate",
    format: "percent",
    fractionDigits: 2,
    higherIsBetter: false,
    target: 0.5,
    targetLabel: "Budget 0.50%",
    points: DATES.map((d, i) => ({
      ...d,
      value: ERROR_VALUES[i],
      baseline: Number((ERROR_VALUES[i] + 0.08).toFixed(2)),
      note:
        i === 18
          ? "Upstream timeout spike during region failover."
          : i === 29
            ? "Lowest 30-day error rate after retry backoff fix."
            : undefined,
      status: i === 18 ? "danger" : i === 29 ? "success" : undefined,
    })),
  },
]

export function Example() {
  return (
    <div style={{ width: "min(100%, 48rem)", "min-width": "0" }}>
      <MetricExplorer
        title="Service metrics"
        metrics={metrics}
        defaultMetricId="latency"
        defaultPeriod="14d"
      />
    </div>
  )
}
