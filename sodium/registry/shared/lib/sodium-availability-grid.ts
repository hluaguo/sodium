/** Framework-independent model for the Availability Grid block. Dates are plain `YYYY-MM-DD` days. */

export type AvailabilityPerson = {
  id: string
  name: string
  role?: string
  /** Team or discipline; enables the team filter. */
  group?: string
  /** Image URL; initials show until it loads. */
  avatar?: string
  /** Bookable hours per day. Defaults to the grid's `capacity`. */
  capacity?: number
}

export type AvailabilityEntry = {
  person: string
  /** `YYYY-MM-DD`. */
  date: string
  /** Hours already committed that day. */
  booked?: number
  /** Not working: leave, holiday, travel. */
  off?: boolean
  /** Why, or anything worth knowing, like "Half day" or "Parental leave". */
  note?: string
  /** What the hours are spent on. */
  work?: string[]
}

export type AvailabilityStatus = "free" | "partial" | "full" | "over" | "off"
export type AvailabilitySelection = { person: string; date: string }

export type AvailabilityCell = {
  person: AvailabilityPerson
  date: string
  capacity: number
  booked: number
  free: number
  /** Booked share of capacity, 0 to 1 (over-booking clamps to 1). */
  load: number
  status: AvailabilityStatus
  note?: string
  work: string[]
}

export type AvailabilityGridProps = {
  people: AvailabilityPerson[]
  entries: AvailabilityEntry[]
  /** Heading and accessible name. Defaults to "Availability". */
  label?: string
  /** First visible day. Defaults to the Monday of `today`'s week. */
  start?: string
  defaultStart?: string
  onStartChange?: (start: string) => void
  /** Visible days. Defaults to 10 (two working weeks). */
  days?: number
  /** Show Saturdays and Sundays. */
  weekends?: boolean
  /** Marks the current day and powers the Today button. Defaults to the local date. */
  today?: string
  /** Hours per person per day when a person has no `capacity`. Defaults to 8. */
  capacity?: number
  /** A focused day: its column stands out and the capacity filter checks only that day. */
  day?: string | null
  defaultDay?: string | null
  onDayChange?: (day: string | null) => void
  /** Show one team. `null` shows everyone. */
  group?: string | null
  defaultGroup?: string | null
  onGroupChange?: (group: string | null) => void
  /** Hide people without free hours in view (or on the focused day). */
  availableOnly?: boolean
  defaultAvailableOnly?: boolean
  onAvailableOnlyChange?: (availableOnly: boolean) => void
  /** The person and day shown in the details. */
  selected?: AvailabilitySelection | null
  defaultSelected?: AvailabilitySelection | null
  onSelectedChange?: (selected: AvailabilitySelection | null) => void
  /** Label of the details action, like "Request time". Defaults to "Request time". */
  actionLabel?: string
  /** Shows the details action. Return a Promise to keep the button pending. */
  onAction?: (cell: AvailabilityCell) => unknown
  locale?: string
}

const DAY = 86_400_000

export function availabilityParse(day: string) {
  const [y, m, d] = day.split("-").map(Number)
  return Date.UTC(y || 1970, (m || 1) - 1, d || 1)
}
export const availabilityIso = (time: number) => new Date(time).toISOString().slice(0, 10)
export const availabilityAdd = (day: string, count: number) => availabilityIso(availabilityParse(day) + count * DAY)
const weekday = (day: string) => new Date(availabilityParse(day)).getUTCDay()
export const availabilityIsWeekend = (day: string) => weekday(day) === 0 || weekday(day) === 6
export const availabilityIsMonday = (day: string) => weekday(day) === 1

export function availabilityToday() {
  const now = new Date()
  return availabilityIso(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()))
}

export function availabilityWeekStart(day: string) {
  return availabilityAdd(day, -((weekday(day) + 6) % 7))
}

/** The visible days from `start`, skipping weekends unless asked. */
export function availabilityDates(start: string, days = 10, weekends = false) {
  const dates: string[] = []
  let day = start
  while (!weekends && availabilityIsWeekend(day)) day = availabilityAdd(day, 1)
  while (dates.length < Math.max(1, days)) {
    if (weekends || !availabilityIsWeekend(day)) dates.push(day)
    day = availabilityAdd(day, 1)
  }
  return dates
}

/** The start of the previous or next page of the same length. */
export function availabilityShift(start: string, days = 10, weekends = false, direction: 1 | -1 = 1) {
  if (direction === 1) {
    const dates = availabilityDates(start, days, weekends)
    return availabilityDates(availabilityAdd(dates[dates.length - 1], 1), 1, weekends)[0]
  }
  let day = start
  let count = 0
  while (count < Math.max(1, days)) {
    day = availabilityAdd(day, -1)
    if (weekends || !availabilityIsWeekend(day)) count++
  }
  return day
}

export function availabilityIndex(entries: AvailabilityEntry[]) {
  const index = new Map<string, AvailabilityEntry>()
  for (const entry of entries) index.set(`${entry.person}|${entry.date}`, entry)
  return index
}

export function availabilityCell(
  person: AvailabilityPerson,
  date: string,
  index: Map<string, AvailabilityEntry>,
  fallback = 8,
): AvailabilityCell {
  const entry = index.get(`${person.id}|${date}`)
  const capacity = Math.max(0, person.capacity ?? fallback)
  const off = !!entry?.off || capacity === 0
  const booked = off ? 0 : Math.max(0, entry?.booked ?? 0)
  const free = off ? 0 : Math.max(0, capacity - booked)
  const load = off || !capacity ? 0 : Math.min(1, booked / capacity)
  const status: AvailabilityStatus = off
    ? "off"
    : booked > capacity
      ? "over"
      : booked === capacity
        ? "full"
        : booked > 0
          ? "partial"
          : "free"
  return {
    person,
    date,
    capacity: off ? 0 : capacity,
    booked,
    free,
    load,
    status,
    note: entry?.note,
    work: entry?.work ?? [],
  }
}

export function availabilityGroups(people: AvailabilityPerson[]) {
  return Array.from(new Set(people.map((person) => person.group).filter((group): group is string => !!group)))
}

export function availabilityHours(hours: number, locale?: string) {
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(hours)} h`
}

export function availabilityDescribe(cell: AvailabilityCell, locale?: string) {
  const h = (value: number) => availabilityHours(value, locale)
  switch (cell.status) {
    case "off":
      return cell.note ? `Off, ${cell.note}` : "Off"
    case "free":
      return `${h(cell.free)} free`
    case "partial":
      return `${h(cell.free)} free, ${h(cell.booked)} of ${h(cell.capacity)} booked`
    case "full":
      return "Fully booked"
    case "over":
      return `Over by ${h(cell.booked - cell.capacity)}`
  }
}

const formatter = (locale: string | undefined, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(locale, { timeZone: "UTC", ...options })

export function availabilityDay(day: string, locale?: string) {
  const date = new Date(availabilityParse(day))
  return {
    weekday: formatter(locale, { weekday: "short" }).format(date),
    number: formatter(locale, { day: "numeric" }).format(date),
    long: formatter(locale, { weekday: "long", day: "numeric", month: "long" }).format(date),
  }
}

export function availabilityRange(first: string, last: string, locale?: string) {
  const format = formatter(locale, { day: "numeric", month: "short" })
  const a = new Date(availabilityParse(first))
  const b = new Date(availabilityParse(last))
  return first === last ? format.format(a) : format.formatRange(a, b)
}

export function availabilityInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("")
}

/** Arrow, Home and End movement between grid cells; returns the cell button to focus. */
export function availabilityGridKey(event: KeyboardEvent, table: HTMLElement | undefined | null) {
  if (!table || event.altKey || event.ctrlKey || event.metaKey) return null
  const current = (event.target as HTMLElement | null)?.closest?.<HTMLElement>("[data-sd-avail-cell]")
  if (!current) return null
  let row = Number(current.dataset.row)
  let col = Number(current.dataset.col)
  const rows = table.querySelectorAll("[data-slot='availability-grid-row']").length
  const cols = table.querySelectorAll("thead th[data-date]").length
  switch (event.key) {
    case "ArrowRight":
      col++
      break
    case "ArrowLeft":
      col--
      break
    case "ArrowDown":
      row++
      break
    case "ArrowUp":
      row--
      break
    case "Home":
      col = 0
      break
    case "End":
      col = cols - 1
      break
    default:
      return null
  }
  row = Math.max(0, Math.min(rows - 1, row))
  col = Math.max(0, Math.min(cols - 1, col))
  return table.querySelector<HTMLElement>(`[data-sd-avail-cell][data-row="${row}"][data-col="${col}"]`)
}
