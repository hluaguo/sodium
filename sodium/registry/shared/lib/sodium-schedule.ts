import { readClock } from "./sodium-clock"

export type ScheduleItem = { id: string; start: number; end: number }
export type ScheduleOptions = { timeZone: string; locale?: string; hour12?: boolean }

export function scheduleDays<T extends ScheduleItem>(items: readonly T[], options: ScheduleOptions) {
  const { locale, timeZone } = options
  const format = new Intl.DateTimeFormat(locale, { timeZone, weekday: "short", month: "short", day: "numeric" })
  const dates = new Map<string, string>()
  const seen = new Set<string>()
  function day(time: number) {
    const instant = new Date(time)
    const reading = readClock(options, instant)
    const date = reading.datetime.slice(0, 10)
    let label = dates.get(date)
    if (!label) {
      label = format.format(instant)
      dates.set(date, label)
    }
    return { date, label, time: reading.time, datetime: instant.toISOString() }
  }
  const rows = items
    .toSorted((a, b) => a.start - b.start)
    .map((item) => {
      if (!item.id || seen.has(item.id)) throw new RangeError("Each schedule entry needs a unique ID.")
      if (!(item.end > item.start)) throw new RangeError("Each schedule entry must end after it starts.")
      seen.add(item.id)
      return { item, start: day(item.start), end: day(item.end) }
    })
  const days = new Map<string, { date: string; label: string; rows: typeof rows }>()
  for (const row of rows) {
    const { date, label } = row.start
    const group = days.get(date)
    if (group) group.rows.push(row)
    else days.set(date, { date, label, rows: [row] })
  }
  return [...days.values()]
}

export function scheduleSummary<T extends ScheduleItem>(items: readonly T[], saved: readonly string[]) {
  const selection = new Set(saved)
  const entries = items.filter((item) => selection.has(item.id)).sort((a, b) => a.start - b.start)
  const overlaps = new Set<string>()
  let active: T | undefined
  let duration = 0
  for (const item of entries) {
    if (active && item.start < active.end) {
      overlaps.add(active.id)
      overlaps.add(item.id)
      if (item.end <= active.end) continue
      duration += item.end - active.end
    } else duration += item.end - item.start
    active = item
  }
  return { entries, overlaps, duration }
}
