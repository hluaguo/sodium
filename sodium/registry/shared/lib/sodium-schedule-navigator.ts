import { scheduleDays, type ScheduleItem } from "./sodium-schedule"
import type { TimeZoneOption } from "./sodium-time-zone-picker"

export type ProgramOptions = {
  zones: readonly TimeZoneOption[]
  timeZone?: string
  locale?: string
  hour12?: boolean
}

export type ScheduleProgram = ReturnType<typeof scheduleProgram>
export type ScheduleNavigatorProps = {
  program: ScheduleProgram
  headingLevel?: 2 | 3 | 4
  date?: string
  saved?: readonly string[]
  onDateChange: (date?: string) => void
  onTimeZoneChange?: (timeZone: string) => void
}

export function scheduleProgram(sessions: readonly ScheduleItem[], options: ProgramOptions) {
  const { zones, locale, hour12 } = options
  const ids = zones.map((zone) => (typeof zone === "string" ? zone : zone.value))
  const timeZone = options.timeZone && ids.includes(options.timeZone) ? options.timeZone : (ids[0] ?? "UTC")
  const groups = scheduleDays(sessions, { timeZone, locale, hour12 })
  const days = groups.map(({ date, label, rows }) => {
    const first = rows[0].item.start
    const last = rows.reduce((end, row) => Math.max(end, row.item.end), first)
    const lanes: number[] = []
    const bars = rows.map(({ item }) => {
      const available = lanes.findIndex((end) => end <= item.start)
      const lane = available < 0 ? lanes.length : available
      lanes[lane] = item.end
      return {
        id: item.id,
        lane: lane + 1,
        start: ((item.start - first) / (last - first)) * 100 + "%",
        width: ((item.end - item.start) / (last - first)) * 100 + "%",
      }
    })
    return { date, label, first, last, bars }
  })
  const first = days[0]?.first
  const last = days.reduce((end, day) => Math.max(end, day.last), first)
  const range = days.length
    ? new Intl.DateTimeFormat(locale, {
        timeZone,
        day: "numeric",
        month: "short",
        year: "numeric",
      }).formatRange(first, last - 1)
    : ""
  return { days, range, first, count: sessions.length, zones, timeZone, locale, hour12 }
}

export function dayDescription(day: ScheduleProgram["days"][number], saved: ReadonlySet<string>) {
  const count = day.bars.length
  const selected = day.bars.filter((bar) => saved.has(bar.id)).length
  return count + (count === 1 ? " session" : " sessions") + (selected ? ", " + selected + " saved" : "")
}
