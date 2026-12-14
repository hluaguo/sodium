import { dayNumber, timeBuckets, type TimeBucket, type TimeInterval } from "@/lib/sodium-time-buckets"
import { toCsv } from "@/lib/sodium-csv"
import type { CsvDataset } from "@/lib/sodium-csv-import"

export const metrics = [
  { id: "visits", label: "Visits" },
  { id: "views", label: "Page views" },
  { id: "conversions", label: "Conversions" },
] as const
export type TrafficMetric = (typeof metrics)[number]["id"]
export type TrafficRow = {
  date: string
  page: string
  source: string
  visits: number
  views: number
  conversions: number
}
export type TrafficExport = { name: string; csv: string; count: number }
export type TrafficView = {
  metric: TrafficMetric
  range?: [number, number]
  page?: string
  source?: string
}
export type SiteAnalyticsProps = {
  headingLevel?: 1 | 2 | 3
  title?: string
  rows?: readonly TrafficRow[]
  defaultMetric?: TrafficMetric
  onImport?: (rows: readonly TrafficRow[], name: string) => void | Promise<void>
  onExport?: (file: TrafficExport) => void | Promise<void>
  onViewChange?: (view: TrafficView) => void
}
const columns = ["date", "page", "source", "visits", "views", "conversions"] as const
export const csvHeader = columns.join(",")
const number = new Intl.NumberFormat("en-US")
const percent = new Intl.NumberFormat("en-US", {
  style: "percent",
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
})
const dateLabel = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })

export function importTraffic(data: CsvDataset): TrafficRow[] {
  const header = data.columns.map((column) => column.trim().toLowerCase())
  const missing = columns.filter((name) => !header.includes(name))
  if (missing.length) throw new Error("Missing columns – " + missing.join(", ") + ". Use the first row as the header.")
  if (!data.rows.length) throw new Error("Include at least one traffic row.")
  const order = columns.map((name) => header.indexOf(name))
  return data.rows.map((row, i) => {
    const [date, page, source, ...counts] = order.map((index) => row[index]?.trim() ?? "")
    const record = "Row " + (i + 2)
    if (dayNumber(date) === undefined) throw new Error(record + " needs a valid date in YYYY-MM-DD format.")
    if (!page || !source) throw new Error(record + " needs both a page and a source.")
    const [visits, views, conversions] = counts.map((value, j) => {
      const n = Number(value)
      if (!/^\d+$/.test(value) || !Number.isSafeInteger(n))
        throw new Error(record + " needs a nonnegative whole number for " + columns[j + 3] + ".")
      return n
    })
    return { date, page, source, visits, views, conversions }
  })
}

const windows: Record<TimeInterval, readonly [number, number, string]> = {
  day: [7, 28, "D"],
  month: [3, 12, "M"],
  year: [3, 5, "Y"],
}

export function trafficCalendar(rows: readonly TrafficRow[]) {
  const { buckets, interval } = timeBuckets(rows, (row) => row.date)
  const count = buckets.length
  const [short, long, suffix] = windows[interval]
  const presets = [short, long]
    .filter((n) => n < count)
    .map((n) => ({ value: String(n), label: n + suffix, start: count - n }))
  presets.push({ value: "all", label: "All", start: 0 })
  const initial = Math.max(0, count - long)
  const span = (start: number, end: number) => {
    if (interval === "day") {
      const instant = (i: number) => new Date(buckets[i].key + "T00:00:00Z")
      return dateLabel.formatRange(instant(start), instant(end))
    }
    return start === end ? buckets[start].label : buckets[start].label + " – " + buckets[end].label
  }
  return { buckets, initial, presets, span, interval }
}

type TrafficCalendar = ReturnType<typeof trafficCalendar>
type Totals = Pick<TrafficRow, TrafficMetric>
const empty = (): Totals => ({ visits: 0, views: 0, conversions: 0 })
const add = (sum: Totals, row: Totals) => {
  sum.visits += row.visits
  sum.views += row.views
  sum.conversions += row.conversions
}
function matches(row: TrafficRow, view: Pick<TrafficView, "page" | "source">) {
  return (!view.page || row.page === view.page) && (!view.source || row.source === view.source)
}

export function trafficSeries(calendar: TrafficCalendar, page?: string, source?: string) {
  const filter = { page, source }
  return calendar.buckets.map(({ rows }) => {
    if (!rows.length) return null
    const sum = empty()
    let count = 0
    for (const row of rows) {
      if (!matches(row, filter)) continue
      add(sum, row)
      count++
    }
    return { ...sum, count }
  })
}

function ranked(
  buckets: TimeBucket<TrafficRow>[],
  view: TrafficView,
  group: "page" | "source",
  start: number,
  end: number,
  compare: boolean,
) {
  const other = group === "page" ? "source" : "page"
  const length = end - start + 1
  const stride = Math.ceil(length / 64)
  const counts = Array.from({ length: Math.ceil(length / stride) }, () => 0)
  for (let i = start; i <= end; i++) {
    if (buckets[i].rows.length) counts[Math.floor((i - start) / stride)]++
  }
  const rows = new Map<
    string,
    { id: string; label: string; value: number; previous?: number; history: (number | null)[] }
  >()
  for (let i = compare ? start - length : start; i <= end; i++) {
    const index = Math.floor((i - start) / stride)
    for (const entry of buckets[i].rows) {
      if (view[other] && entry[other] !== view[other]) continue
      const id = entry[group]
      let row = rows.get(id)
      if (!row) {
        row = { id, label: id, value: 0, previous: compare ? 0 : undefined, history: counts.map((n) => (n ? 0 : null)) }
        rows.set(id, row)
      }
      const value = entry[view.metric]
      if (i < start) row.previous = (row.previous ?? 0) + value
      else {
        row.value += value
        row.history[index] = (row.history[index] ?? 0) + value / counts[index]
      }
    }
  }
  return [...rows.values()]
}

export function trafficReport(calendar: TrafficCalendar, series: ReturnType<typeof trafficSeries>, view: TrafficView) {
  const { buckets, presets, span, initial } = calendar
  const last = buckets.length - 1
  if (last < 0) return
  const end = Math.min(last, Math.max(0, view.range?.[1] ?? last))
  const start = Math.min(end, Math.max(0, view.range?.[0] ?? initial))
  const length = end - start + 1
  const current = series.slice(start, end + 1)
  const previous = start >= length ? series.slice(start - length, start) : []
  const compare = previous.length > 0 && previous.every(Boolean) && current.every(Boolean)
  const total = empty()
  const baseline = empty()
  for (const values of current) if (values) add(total, values)
  for (const values of previous) if (values) add(baseline, values)
  const summary = metrics.map(({ id, label }) => {
    const delta = compare && baseline[id] > 0 ? percent.format((total[id] - baseline[id]) / baseline[id]) : undefined
    return { id, label, amount: number.format(total[id]), delta }
  })
  const title = metrics.find((item) => item.id === view.metric)!.label
  const timeline = buckets.map(({ label }, i) => ({ label, value: series[i]?.[view.metric] }))
  const chart = timeline.slice(start, end + 1).map((item, i) => ({ ...item, comparison: previous[i]?.[view.metric] }))
  const pages = ranked(buckets, view, "page", start, end, compare)
  const sources = ranked(buckets, view, "source", start, end, compare)
  const filtered = () => buckets.slice(start, end + 1).flatMap(({ rows }) => rows.filter((row) => matches(row, view)))
  return {
    start,
    end,
    title,
    timeline,
    chart,
    summary,
    pages,
    sources,
    compare,
    span: span(start, end),
    previousSpan: previous.length ? span(start - length, start - 1) : undefined,
    preset: end === last ? (presets.find((option) => option.start === start)?.value ?? null) : null,
    count: current.reduce((n, values) => n + (values?.count ?? 0), 0),
    exportFile(): TrafficExport {
      const rows = filtered()
      const csv = toCsv([columns, ...rows.map((row) => columns.map((key) => row[key]))], { escapeFormulas: true })
      return { name: "traffic-" + buckets[start].key + "-" + buckets[end].key + ".csv", count: rows.length, csv }
    },
  }
}
