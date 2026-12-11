/**
 * Wall-clock time for an IANA time zone, framework-free. `watchClock` ticks on
 * minute (or second) boundaries and pauses while the tab is hidden, so a page
 * of clocks costs one timer each and never drifts.
 */

export type ClockOptions = {
  /** IANA time zone, like "Europe/London". Defaults to the viewer's zone. */
  timeZone?: string
  /** BCP 47 locale used for the time text. Defaults to the viewer's locale. */
  locale?: string
  /** 12-hour (`true`) or 24-hour (`false`) text. Defaults to the locale. */
  hour12?: boolean
  /** Include seconds. */
  seconds?: boolean
}

export type ClockReading = {
  /** Locale text, like "14:32" or "2:32 PM". */
  time: string
  /** Machine-readable local time with its UTC offset, for `<time datetime>`. */
  datetime: string
  /** The zone's offset from UTC in minutes at this instant. */
  offsetMinutes: number
  /** The zone's offset minus the viewer's, in minutes. Positive means ahead. */
  relativeMinutes: number
}

const pad = (value: number) => String(Math.abs(value)).padStart(2, "0")
const formatters = new Map<string, Intl.DateTimeFormat>()
function formatter(key: string, create: () => Intl.DateTimeFormat) {
  let value = formatters.get(key)
  if (!value) formatters.set(key, (value = create()))
  return value
}

/** Calendar fields of an instant as seen in a time zone. */
function fields(date: Date, timeZone?: string) {
  const parts = formatter(
    `fields:${timeZone ?? ""}`,
    () =>
      new Intl.DateTimeFormat("en-US", {
        timeZone,
        hourCycle: "h23",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }),
  ).formatToParts(date)
  const get = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value ?? 0)
  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
    hour: get("hour") % 24,
    minute: get("minute"),
    second: get("second"),
  }
}

/** The zone's offset from UTC in minutes at `date`. */
export function zoneOffset(date: Date, timeZone?: string) {
  const f = fields(date, timeZone)
  const asUtc = Date.UTC(f.year, f.month - 1, f.day, f.hour, f.minute, f.second)
  return Math.round((asUtc - Math.floor(date.getTime() / 1000) * 1000) / 60_000)
}

/** Read the time in a zone at `date` (defaults to now). */
export function readClock(options: ClockOptions = {}, date = new Date()): ClockReading {
  const { timeZone, locale, hour12, seconds } = options
  const time = formatter(
    `time:${timeZone ?? ""}:${locale ?? ""}:${hour12 ?? ""}:${seconds ? 1 : 0}`,
    () =>
      new Intl.DateTimeFormat(locale, {
        timeZone,
        hour: "numeric",
        minute: "2-digit",
        second: seconds ? "2-digit" : undefined,
        hour12,
      }),
  ).format(date)
  const f = fields(date, timeZone)
  const offsetMinutes = zoneOffset(date, timeZone)
  const sign = offsetMinutes < 0 ? "-" : "+"
  const datetime = `${f.year}-${pad(f.month)}-${pad(f.day)}T${pad(f.hour)}:${pad(f.minute)}${seconds ? `:${pad(f.second)}` : ""}${sign}${pad(Math.trunc(offsetMinutes / 60))}:${pad(offsetMinutes % 60)}`
  return { time, datetime, offsetMinutes, relativeMinutes: offsetMinutes - zoneOffset(date) }
}

/** "8h ahead", "2h 30m behind" or "Same time", for a relative offset in minutes. */
export function describeOffset(minutes: number) {
  if (minutes === 0) return "Same time"
  const hours = Math.floor(Math.abs(minutes) / 60)
  const rest = Math.abs(minutes) % 60
  const span = [hours ? `${hours}h` : "", rest ? `${rest}m` : ""].filter(Boolean).join(" ")
  return `${span} ${minutes > 0 ? "ahead" : "behind"}`
}

/**
 * Call `onTick` now and then on every minute (or second) boundary. Ticks stop
 * while the document is hidden and resume with a fresh reading when it shows.
 * Returns a function that stops the clock.
 */
export function watchClock(onTick: (now: Date) => void, options: { seconds?: boolean; document?: Document } = {}) {
  const doc = options.document ?? (typeof document === "undefined" ? undefined : document)
  const step = options.seconds ? 1000 : 60_000
  let timer: ReturnType<typeof setTimeout> | undefined
  const schedule = () => {
    clearTimeout(timer)
    timer = undefined
    if (doc?.hidden) return
    const now = new Date()
    onTick(now)
    timer = setTimeout(schedule, step - (now.getTime() % step) + 5)
  }
  const visibility = () => schedule()
  doc?.addEventListener("visibilitychange", visibility)
  schedule()
  return () => {
    clearTimeout(timer)
    doc?.removeEventListener("visibilitychange", visibility)
  }
}
