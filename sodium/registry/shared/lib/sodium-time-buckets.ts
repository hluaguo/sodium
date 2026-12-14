export type TimeInterval = "day" | "month" | "year"
export type TimeBucket<T> = {
  key: string
  label: string
  rows: T[]
}

const dayMs = 86400000
const monthName = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" })

export function dayNumber(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return
  const time = Date.parse(date + "T00:00:00Z")
  if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== date) return
  return time / dayMs
}

const instant = (day: number) => new Date(day * dayMs)
const monthOf = (date: Date) => date.getUTCFullYear() * 12 + date.getUTCMonth()
const monthKey = (year: number, month: number) =>
  String(year).padStart(4, "0") + "-" + String(month + 1).padStart(2, "0")
const startOf = (day: number, interval: TimeInterval) =>
  interval === "day" ? day : interval === "month" ? monthOf(instant(day)) : instant(day).getUTCFullYear()

function period(index: number, interval: TimeInterval) {
  if (interval === "year") {
    const key = String(index).padStart(4, "0")
    return { key, label: key }
  }
  if (interval === "month") {
    const year = Math.floor(index / 12)
    const month = index % 12
    const key = monthKey(year, month)
    return { key, label: monthName.format(new Date(key + "-01T00:00:00Z")) + " " + year }
  }
  const date = instant(index)
  return { key: date.toISOString().slice(0, 10), label: monthName.format(date) + " " + date.getUTCDate() }
}

export function timeBuckets<T>(records: readonly T[], dayOf: (row: T) => string, unit: TimeInterval | "auto" = "auto") {
  const groups = new Map<string, { day: number; rows: T[] }>()
  let first = Infinity
  let last = -Infinity
  for (const [index, row] of records.entries()) {
    const key = dayOf(row)
    const group = groups.get(key)
    if (group) {
      group.rows.push(row)
      continue
    }
    const day = dayNumber(key)
    if (day === undefined) throw new RangeError("Record " + (index + 1) + " needs a valid date in YYYY-MM-DD format.")
    groups.set(key, { day, rows: [row] })
    first = Math.min(first, day)
    last = Math.max(last, day)
  }
  const interval: TimeInterval =
    unit !== "auto" ? unit : last - first < 730 ? "day" : last - first < 36525 ? "month" : "year"
  const buckets: TimeBucket<T>[] = []
  if (!groups.size) return { interval, buckets }
  const from = startOf(first, interval)
  const to = startOf(last, interval)
  if (to - from >= 20000) throw new RangeError("More than 20,000 time buckets. Use auto, month or year.")
  for (let index = from; index <= to; index++) buckets.push({ ...period(index, interval), rows: [] })
  for (const group of groups.values()) {
    const bucket = buckets[startOf(group.day, interval) - from]
    for (const row of group.rows) bucket.rows.push(row)
  }
  return { interval, buckets }
}
