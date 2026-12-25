import { readClock } from "@/lib/sodium-clock"
import { toICalendar } from "@/lib/sodium-icalendar"
import { scheduleDays, scheduleSummary, type ScheduleOptions } from "@/lib/sodium-schedule"
import type { AgendaSession, SessionAgendaProps } from "@/lib/sodium-session-agenda"
import type { ProgramOptions, ScheduleProgram } from "@/lib/sodium-schedule-navigator"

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

function conferenceCounts(sessions: readonly AgendaSession[], key: "track" | "room") {
  const counts = new Map<string, number>()
  for (const item of sessions) {
    const name = item[key]
    if (name) counts.set(name, (counts.get(name) ?? 0) + 1)
  }
  return Array.from(counts, ([name, count]) => ({ name, count }))
}

export function conferenceGuide(sessions: readonly AgendaSession[]) {
  const tracks = conferenceCounts(sessions, "track")
  const rooms = conferenceCounts(sessions, "room")
  let all = "All"
  while (tracks.some(({ name }) => name === all)) all += " tracks"
  return { tracks, rooms, all }
}

function conferenceTimes(sessions: readonly AgendaSession[], options: ScheduleOptions) {
  return scheduleDays(sessions, options).flatMap((day) =>
    day.rows.map(({ item, start, end }) => ({
      item,
      date: start.date,
      datetime: start.datetime,
      time: day.label + " · " + start.time + "–" + (start.date === end.date ? "" : end.label + " ") + end.time,
    })),
  )
}

export function conferenceTimetable(sessions: readonly AgendaSession[], program: ScheduleProgram) {
  const items = new Map(sessions.map((item) => [item.id, item]))
  const clock = (time: number) => readClock(program, new Date(time))
  const minutes = (time: number) => {
    const [hour, minute] = clock(time).datetime.slice(11, 16).split(":").map(Number)
    return hour * 60 + minute
  }
  const placed = program.days.map((day) =>
    day.bars.flatMap(({ id, lane }) => {
      const item = items.get(id)
      if (!item) return []
      const start = minutes(item.start)
      return [{ item, lane, start, length: (item.end - item.start) / 60000 }]
    }),
  )
  const all = placed.flat()
  const used = new Set<number>()
  for (const { start, length } of all) {
    for (let hour = Math.floor(start / 60); hour * 60 < start + length; hour++) used.add(hour)
  }
  const hours = [...used].sort((a, b) => a - b)
  const share = (length: number) => (100 * length) / (60 * hours.length) + "%"
  const anchor = all[0]
  return {
    hours: hours.map((hour) => ({
      hour,
      label: clock(anchor.item.start + (hour * 60 - anchor.start) * 60000).time.replace(":00 ", " "),
    })),
    days: program.days.map(({ date, label }, index) => ({
      date,
      label,
      entries: placed[index].map(({ item, lane, start, length }) => ({
        item,
        lane,
        inset: share(hours.indexOf(Math.floor(start / 60)) * 60 + (start % 60)),
        width: share(length),
        label: `${item.title}, ${label}, ${clock(item.start).time} to ${clock(item.end).time}`,
      })),
    })),
  }
}

export function conferenceKeynote(sessions: readonly AgendaSession[], options: ScheduleOptions, date?: string) {
  const keynotes = conferenceTimes(
    sessions.filter((item) => item.track?.toLowerCase() === "keynote"),
    options,
  )
  const now = Date.now()
  return keynotes.find((row) => (date ? row.date >= date : row.item.end > now)) ?? keynotes[0]
}

export function conferenceItinerary(
  sessions: readonly AgendaSession[],
  saved: readonly string[],
  options: ScheduleOptions,
) {
  const summary = scheduleSummary(sessions, saved)
  const minutes = Math.round(summary.duration / 60000)
  return {
    ...summary,
    ids: summary.entries.map((item) => item.id),
    hours: Math.floor(minutes / 60),
    minutes: minutes % 60,
    rows: conferenceTimes(summary.entries, options),
  }
}

export function conferenceSelection(entries: readonly AgendaSession[], track: string, next: string[]) {
  if (!track) return next
  return [...entries.filter((item) => item.track !== track).map((item) => item.id), ...next]
}

export function keepItineraryFocus(panel: HTMLElement | null) {
  if (!panel) return
  const { activeElement } = panel.ownerDocument
  const buttons = [...panel.querySelectorAll<HTMLElement>("[data-sd-conference-remove]")]
  const index = buttons.findIndex((button) => button === activeElement)
  if (index < 0) return
  const next =
    buttons[index + 1] ??
    buttons[index - 1] ??
    panel.querySelector<HTMLElement>("[data-slot=conference-itinerary-title]")
  requestAnimationFrame(() => {
    if (!buttons[index].isConnected && panel.ownerDocument.activeElement === panel.ownerDocument.body) next?.focus()
  })
}

export function tiltItinerary(
  event: Pick<PointerEvent, "clientX" | "clientY" | "pointerType" | "type"> & { currentTarget: HTMLElement },
) {
  const panel = event.currentTarget
  const artwork = panel.querySelector<HTMLElement>("[data-sd-conference-pass]")
  if (!artwork) return
  if (
    event.type !== "pointermove" ||
    event.pointerType === "touch" ||
    panel.ownerDocument.defaultView?.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    artwork.style.removeProperty("--_itinerary-x")
    artwork.style.removeProperty("--_itinerary-y")
    return
  }
  const rect = panel.getBoundingClientRect()
  const axis = (offset: number, size: number) => String(Math.min(1, Math.max(-1, (2 * offset) / Math.max(size, 1) - 1)))
  artwork.style.setProperty("--_itinerary-x", axis(event.clientX - rect.left, rect.width))
  artwork.style.setProperty("--_itinerary-y", axis(event.clientY - rect.top, rect.height))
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
