export type MeetingSlot = { time: string; unavailable?: boolean }
export type MeetingDay = { date: string; slots: readonly MeetingSlot[] }
export type MeetingWeek = { days: readonly MeetingDay[] }
export type MeetingSelection = { date: string; time: string }

export type MeetingPlannerProps = {
  title: string
  host: string
  duration: number
  location: string
  timezone: string
  weeks: readonly MeetingWeek[]
  /** The application owns the booking; return a Promise to show pending. */
  onSchedule: (selection: MeetingSelection) => unknown
  /** Optional booking confirmation or error supplied by the application. */
  message?: string
}

export function meetingDate(date: string, options: Intl.DateTimeFormatOptions): string {
  const value = new Date(date + "T00:00:00Z")
  return Number.isNaN(value.getTime())
    ? date
    : new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).format(value)
}

export function meetingWeekLabel(week: MeetingWeek | undefined): string {
  const first = week?.days[0]
  const last = week?.days.at(-1)
  if (!first || !last) return "No dates"
  const a = meetingDate(first.date, { month: "short", day: "numeric" })
  const b = meetingDate(last.date, { month: "short", day: "numeric" })
  const year = meetingDate(last.date, { year: "numeric" })
  return first.date === last.date ? a + ", " + year : a + " – " + b + ", " + year
}

export function meetingDayLabel(date: string): string {
  return meetingDate(date, { weekday: "short", month: "short", day: "numeric", year: "numeric" })
}

export function meetingInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("")
}

export const availableSlots = (day: MeetingDay) => day.slots.filter((slot) => !slot.unavailable).length
export const defaultMeetingDay = (week: MeetingWeek | undefined) =>
  week?.days.find((day) => availableSlots(day) > 0) ?? week?.days[0]
