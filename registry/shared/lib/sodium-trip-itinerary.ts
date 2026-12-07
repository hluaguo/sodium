/**
 * Framework-free helpers and types for TripItinerary.
 * Pure data transforms, time formatting, and schematic route geometry.
 */

export type TripActivityCategory = "sight" | "dining" | "culture" | "transit" | "stay"

export type TripActivityStatus = "confirmed" | "flexible"

export type TripActivity = {
  id: string
  title: string
  /** Local start time in 24-hour `HH:MM` format (e.g. `"09:30"`). */
  time: string
  /** Planned duration in minutes. */
  durationMinutes: number
  category: TripActivityCategory
  /** Neighborhood, landmark, or stop area. */
  area: string
  /** Concise story or practical note for the stop. */
  note?: string
  /** Optional travel connector from the previous stop (e.g. `"12 min walk"`). */
  transit?: string
  /** Reservation or commitment state. Defaults to `"flexible"`. */
  status?: TripActivityStatus
}

export type TripDay = {
  id: string
  /** Short tab label, e.g. `"Day 1"`. */
  label: string
  /** Short calendar date, e.g. `"Oct 14"`. */
  date: string
  /** Optional chapter or district theme for the day. */
  theme?: string
  activities: TripActivity[]
}

export type TripItineraryProps = {
  /** Trip heading shown in the block header. */
  title: string
  /** Optional region or route subtitle (e.g. `"Maren & Solis Bay"`). */
  location?: string
  /** Optional date span (e.g. `"Oct 14 – 16"`). */
  dateRange?: string
  /** Accessible name for the itinerary region. Defaults to `title`. */
  label?: string
  /** Controlled multi-day schedule. */
  days?: readonly TripDay[]
  /** Initial multi-day schedule when uncontrolled. */
  defaultDays?: readonly TripDay[]
  /** Called whenever activities are reordered, moved across days, added, updated, or removed. */
  onDaysChange?: (days: TripDay[]) => void
  /** Controlled active day id. */
  dayId?: string
  /** Starting active day id when uncontrolled. Defaults to the first day. */
  defaultDayId?: string
  onDayChange?: (dayId: string) => void
  /** Controlled selected activity id. */
  selectedActivityId?: string | null
  /** Starting selected activity id when uncontrolled. */
  defaultSelectedActivityId?: string | null
  onSelectActivity?: (activityId: string | null) => void
  /** Called after an activity is reordered within a day. */
  onReorderActivity?: (dayId: string, activityId: string, fromIndex: number, toIndex: number) => void
  /** Called after an activity is added to a day. */
  onAddActivity?: (dayId: string, activity: TripActivity) => void
  /** Called after an activity is removed from a day. */
  onRemoveActivity?: (dayId: string, activityId: string) => void
  /** Show the inline add-activity composer. Defaults to `true`. */
  allowAdd?: boolean
  /** Show reorder and cross-day move controls. Defaults to `true`. */
  allowReorder?: boolean
}

export const TRIP_ACTIVITY_CATEGORIES: readonly { value: TripActivityCategory; label: string }[] = [
  { value: "sight", label: "Sight" },
  { value: "culture", label: "Culture" },
  { value: "dining", label: "Dining" },
  { value: "transit", label: "Transit" },
  { value: "stay", label: "Stay" },
]

const CATEGORY_LABELS: Record<TripActivityCategory, string> = {
  sight: "Sight",
  dining: "Dining",
  culture: "Culture",
  transit: "Transit",
  stay: "Stay",
}

export function tripCategoryLabel(category: TripActivityCategory): string {
  return CATEGORY_LABELS[category] ?? "Sight"
}

export function tripStatusLabel(status?: TripActivityStatus): string {
  return status === "confirmed" ? "Confirmed" : "Flexible"
}

export function formatStopNumber(index: number): string {
  return String(index + 1).padStart(2, "0")
}

export function formatDuration(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes))
  const hours = Math.floor(safe / 60)
  const mins = safe % 60
  if (hours === 0) return `${mins}m`
  if (mins === 0) return `${hours}h`
  return `${hours}h ${mins}m`
}

export function cloneTripDays(days: readonly TripDay[]): TripDay[] {
  return days.map((day) => ({
    ...day,
    activities: day.activities.map((activity) => ({ ...activity })),
  }))
}

export function resolveActiveDay(days: readonly TripDay[], dayId?: string): TripDay | undefined {
  if (!days.length) return undefined
  return (dayId ? days.find((day) => day.id === dayId) : undefined) ?? days[0]
}

export function resolveActiveActivity(
  day: TripDay | undefined,
  activityId?: string | null,
): TripActivity | undefined {
  if (!day?.activities.length) return undefined
  return (activityId ? day.activities.find((item) => item.id === activityId) : undefined) ?? day.activities[0]
}

export function reorderDayActivities(
  days: readonly TripDay[],
  dayId: string,
  fromIndex: number,
  toIndex: number,
): TripDay[] {
  return days.map((day) => {
    if (day.id !== dayId) return { ...day, activities: day.activities.slice() }
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= day.activities.length ||
      toIndex >= day.activities.length
    ) {
      return { ...day, activities: day.activities.slice() }
    }
    const next = day.activities.slice()
    const [moved] = next.splice(fromIndex, 1)
    next.splice(toIndex, 0, moved)
    // Keep the schedule's time slots in order as activities move between them.
    return { ...day, activities: next.map((activity, index) => ({
      ...activity, time: day.activities[index].time, transit: day.activities[index].transit,
    })) }
  })
}

export function moveActivityToDay(
  days: readonly TripDay[],
  fromDayId: string,
  toDayId: string,
  activityId: string,
): TripDay[] {
  if (fromDayId === toDayId) return cloneTripDays(days)
  const sourceDay = days.find((day) => day.id === fromDayId)
  const targetDay = days.find((day) => day.id === toDayId)
  const activity = sourceDay?.activities.find((item) => item.id === activityId)
  if (!sourceDay || !targetDay || !activity) return cloneTripDays(days)

  const movedActivity: TripActivity = {
    ...activity,
    time: nextActivityTime(targetDay.activities),
  }
  return days.map((day) => {
    if (day.id === fromDayId) {
      return { ...day, activities: day.activities.filter((item) => item.id !== activityId) }
    }
    if (day.id === toDayId) {
      return { ...day, activities: [...day.activities, movedActivity] }
    }
    return { ...day, activities: day.activities.slice() }
  })
}

export function toggleActivityStatus(
  days: readonly TripDay[],
  dayId: string,
  activityId: string,
): TripDay[] {
  return days.map((day) => {
    if (day.id !== dayId) return { ...day, activities: day.activities.slice() }
    return {
      ...day,
      activities: day.activities.map((item) =>
        item.id === activityId
          ? { ...item, status: item.status === "confirmed" ? "flexible" : "confirmed" }
          : item,
      ),
    }
  })
}

export function removeDayActivity(
  days: readonly TripDay[],
  dayId: string,
  activityId: string,
): TripDay[] {
  return days.map((day) =>
    day.id === dayId
      ? { ...day, activities: day.activities.filter((item) => item.id !== activityId) }
      : { ...day, activities: day.activities.slice() },
  )
}

export function nextActivityTime(activities: readonly TripActivity[]): string {
  const last = activities[activities.length - 1]
  if (!last) return "09:00"
  const match = /^(\d{1,2}):(\d{2})$/.exec(last.time.trim())
  if (!match) return "16:00"
  const startMinutes = Number(match[1]) * 60 + Number(match[2])
  const rawNext = startMinutes + Math.max(30, last.durationMinutes) + 30
  const rounded = Math.ceil(rawNext / 15) * 15
  const clamped = Math.min(21 * 60 + 30, Math.max(7 * 60, rounded))
  const hours = Math.floor(clamped / 60)
  const mins = clamped % 60
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`
}

export function createTripActivity(
  day: TripDay,
  input: {
    title: string
    category?: TripActivityCategory
    time?: string
    area?: string
    durationMinutes?: number
  },
): TripActivity {
  const title = input.title.trim()
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 24)
  let id = `${day.id}-${slug || "stop"}-${day.activities.length + 1}`
  let suffix = 2
  while (day.activities.some((item) => item.id === id)) {
    id = `${day.id}-${slug || "stop"}-${day.activities.length + suffix}`
    suffix += 1
  }
  return {
    id,
    title,
    time: input.time?.trim() || nextActivityTime(day.activities),
    durationMinutes: input.durationMinutes ?? 60,
    category: input.category ?? "sight",
    area: input.area?.trim() || day.theme || day.label,
    transit: day.activities.length > 0 ? "10 min walk" : undefined,
    note: "Added to the day route. Reorder or confirm once timing is finalized.",
    status: "flexible",
  }
}

export function appendDayActivity(
  days: readonly TripDay[],
  dayId: string,
  activity: TripActivity,
): TripDay[] {
  return days.map((day) =>
    day.id === dayId
      ? { ...day, activities: [...day.activities, activity] }
      : { ...day, activities: day.activities.slice() },
  )
}

export function tripDayDurationMinutes(day: TripDay | undefined): number {
  if (!day) return 0
  return day.activities.reduce((sum, item) => sum + Math.max(0, item.durationMinutes), 0)
}

export function tripTotalActivities(days: readonly TripDay[]): number {
  return days.reduce((sum, day) => sum + day.activities.length, 0)
}

export type RoutePoint = { x: number; y: number }

/**
 * Deterministic schematic coordinates (percentage 0..100) along a calm coastal wave
 * so the route continuity ribbon stays balanced for 1 to 12+ stops.
 */
export function routeNodePositions(count: number): RoutePoint[] {
  if (count <= 0) return []
  if (count === 1) return [{ x: 50, y: 50 }]
  const startX = 8
  const endX = 92
  const step = (endX - startX) / (count - 1)
  return Array.from({ length: count }, (_, index) => {
    const t = index / (count - 1)
    const x = Number((startX + step * index).toFixed(2))
    const wave = Math.sin(t * Math.PI * 1.75 + 0.35) * 18
    const y = Number((50 - wave).toFixed(2))
    return { x, y }
  })
}

/** Smooth SVG cubic path inside a `1000 x 120` schematic route canvas. */
export function routeSvgPath(points: readonly RoutePoint[]): string {
  if (!points.length) return ""
  const toSvg = (point: RoutePoint) => ({
    x: Number((point.x * 10).toFixed(1)),
    y: Number(((point.y / 100) * 120).toFixed(1)),
  })
  const coords = points.map(toSvg)
  if (coords.length === 1) {
    return `M ${coords[0].x - 36} ${coords[0].y} L ${coords[0].x + 36} ${coords[0].y}`
  }
  let d = `M ${coords[0].x} ${coords[0].y}`
  for (let i = 1; i < coords.length; i += 1) {
    const prev = coords[i - 1]
    const curr = coords[i]
    const midX = Number(((prev.x + curr.x) / 2).toFixed(1))
    d += ` C ${midX} ${prev.y}, ${midX} ${curr.y}, ${curr.x} ${curr.y}`
  }
  return d
}

export function routeProgressRatio(index: number, count: number): number {
  if (count <= 0) return 0
  if (count === 1) return 1
  return Math.max(0, Math.min(1, index / (count - 1)))
}
