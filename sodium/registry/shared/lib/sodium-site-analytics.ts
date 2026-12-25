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
const rate = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 2 })
const fixedRate = new Intl.NumberFormat("en-US", {
  style: "percent",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})
const depth = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 })
const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
const dateLabel = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })

export function trackMetric(
  event: Pick<PointerEvent, "pointerType" | "clientX" | "clientY"> & { currentTarget: HTMLElement },
) {
  const tile = event.currentTarget
  if (
    event.pointerType === "touch" ||
    tile.ownerDocument.defaultView?.matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return
  const { left, top, width, height } = tile.getBoundingClientRect()
  const axis = (offset: number, size: number) => String(Math.max(-1, Math.min(1, (2 * offset) / Math.max(1, size) - 1)))
  tile.style.setProperty("--_metric-x", axis(event.clientX - left, width))
  tile.style.setProperty("--_metric-y", axis(event.clientY - top, height))
}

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
  return { buckets, initial, presets, span, interval, window: count + suffix.toLowerCase() }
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
    const days = new Map<string, Totals>()
    let count = 0
    for (const row of rows) {
      let day = days.get(row.date)
      if (!day) {
        day = empty()
        days.set(row.date, day)
      }
      if (!matches(row, filter)) continue
      add(day, row)
      count++
    }
    const sum = empty()
    for (const day of days.values()) add(sum, day)
    return { ...sum, count, days }
  })
}

function dailyStats(current: ReturnType<typeof trafficSeries>, metric: TrafficMetric) {
  const week = weekdays.map((label) => ({ label, sum: 0, count: 0 }))
  let peak: { date: Date; value: number } | undefined
  let peakRate = 0
  let days = 0
  for (const bucket of current) {
    if (!bucket) continue
    for (const [key, values] of bucket.days) {
      const date = new Date(key + "T00:00:00Z")
      const day = week[(date.getUTCDay() + 6) % 7]
      day.sum += values[metric]
      day.count++
      days++
      if (!peak || values[metric] > peak.value) peak = { date, value: values[metric] }
      if (values.visits) peakRate = Math.max(peakRate, values.conversions / values.visits)
    }
  }
  const averages = week.map((day) => (day.count ? day.sum / day.count : 0))
  const high = Math.max(...averages)
  return {
    days,
    peakRate,
    peak: peak ? number.format(peak.value) + " · " + dateLabel.format(peak.date) : "—",
    cadence: week.map(({ label, count }, index) => {
      const average = Math.round(averages[index])
      const amount = count ? number.format(average) : "—"
      return {
        label,
        amount,
        reading: average >= 10000 ? compact.format(average) : amount,
        weight: high ? averages[index] / high : 0,
      }
    }),
  }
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

const conversionRows = 8

function conversionBySource(buckets: TimeBucket<TrafficRow>[], page: string | undefined, start: number, end: number) {
  const sources = new Map<string, Totals>()
  const all = empty()
  for (const { rows } of buckets.slice(start, end + 1)) {
    for (const row of rows) {
      if (page && row.page !== page) continue
      let source = sources.get(row.source)
      if (!source) {
        source = empty()
        sources.set(row.source, source)
      }
      add(source, row)
      add(all, row)
    }
  }
  const rows = [...sources]
    .filter(([, totals]) => totals.visits > 0)
    .sort(([, a], [, b]) => b.visits - a.visits)
    .slice(0, conversionRows)
    .map(([id, totals]) => ({ id, totals, value: totals.conversions / totals.visits }))
    .sort((a, b) => b.value - a.value)
  const average = all.visits ? all.conversions / all.visits : 0
  const high = Math.max(average, ...rows.map((row) => row.value)) || 1
  return {
    average: all.visits ? fixedRate.format(average) : undefined,
    averageWeight: average / high,
    rows: rows.map(({ id, totals, value }) => ({
      id,
      rate: fixedRate.format(value),
      weight: value / high,
      above: value >= average,
      detail: number.format(totals.conversions) + " of " + number.format(totals.visits) + " visits",
    })),
  }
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
  const daily = dailyStats(current, view.metric)
  const conversionRate = total.visits ? total.conversions / total.visits : undefined
  const summary = metrics.map(({ id, label }) => {
    const value = total[id]
    const change = value - baseline[id]
    const delta = compare && baseline[id] > 0 ? percent.format(change / baseline[id]) : undefined
    return {
      id,
      label,
      value,
      amount: number.format(value),
      delta,
      direction: change > 0 ? "up" : change < 0 ? "down" : "flat",
      history: current.map((bucket) => bucket?.[id]),
    }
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
    conversionRate: conversionRate === undefined ? undefined : conversionRate * 100,
    peakRate: conversionRate === undefined ? "—" : rate.format(daily.peakRate),
    rateWeight: daily.peakRate && conversionRate ? Math.min(1, conversionRate / daily.peakRate) : 0,
    depth: total.visits ? depth.format(total.views / total.visits) : "—",
    peak: daily.peak,
    average: daily.days ? number.format(Math.round(total[view.metric] / daily.days)) : "—",
    previous: compare ? number.format(baseline[view.metric]) : "—",
    cadence: daily.cadence,
    conversion: conversionBySource(buckets, view.page, start, end),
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
