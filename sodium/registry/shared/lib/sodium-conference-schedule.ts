import { toICalendar } from "@/lib/sodium-icalendar"
import { scheduleDays } from "@/lib/sodium-schedule"
import type { AgendaSession, SessionAgendaProps } from "@/lib/sodium-session-agenda"
import type { TimeZoneOption } from "@/lib/sodium-time-zone-picker"

export type ConferenceScheduleProps = Omit<SessionAgendaProps, "date" | "timeZone"> & {
  headingLevel?: 1 | 2 | 3
  id: string
  title: string
  venue?: string
  zones: readonly TimeZoneOption[]
  timeZone?: string
  defaultTimeZone?: string
  onTimeZoneChange?: (zone: string) => void
  onExport?: (calendar: string, sessions: readonly AgendaSession[]) => void
}

export function conferenceZone(zones: readonly TimeZoneOption[], value?: string) {
  const ids = zones.map((zone) => (typeof zone === "string" ? zone : zone.value))
  return value && ids.includes(value) ? value : (ids[0] ?? "UTC")
}

export function conferenceProgram(
  sessions: readonly AgendaSession[],
  timeZone: string,
  locale?: string,
  hour12?: boolean,
) {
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
  return { days, range, first }
}

export function conferenceDuration(ms: number) {
  const minutes = Math.round(ms / 60000)
  const hours = Math.floor(minutes / 60)
  return [hours ? hours + "h" : "", minutes % 60 ? (minutes % 60) + "m" : ""].filter(Boolean).join(" ") || "0m"
}

export function conferenceCalendar(id: string, sessions: readonly AgendaSession[], venue?: string) {
  return toICalendar(
    sessions.map((session) => ({
      uid: encodeURIComponent(session.id) + "@" + encodeURIComponent(id),
      title: session.title,
      start: session.start,
      end: session.end,
      location: [session.room, venue].filter(Boolean).join(", "),
      description: [session.speaker, session.track, session.description].filter(Boolean).join("\n"),
    })),
  )
}
