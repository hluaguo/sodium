import { toICalendar } from "@/lib/sodium-icalendar"
import type { AgendaSession, SessionAgendaProps } from "@/lib/sodium-session-agenda"
import type { ProgramOptions } from "@/lib/sodium-schedule-navigator"

export type ConferenceScheduleProps = Omit<SessionAgendaProps, "date" | "timeZone"> &
  ProgramOptions & {
    headingLevel?: 1 | 2 | 3
    id: string
    title: string
    venue?: string
    defaultTimeZone?: string
    onTimeZoneChange?: (zone: string) => void
    onExport?: (calendar: string, sessions: readonly AgendaSession[]) => void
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
