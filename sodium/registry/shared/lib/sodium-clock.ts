export type ClockOptions = {
  timeZone?: string
  locale?: string
  hour12?: boolean
  twoDigitHour?: boolean
  seconds?: boolean
}

export type ClockReading = {
  time: string
  datetime: string
  offsetMinutes: number
  relativeMinutes: number
}

const pad = (value: number) => String(Math.abs(value)).padStart(2, "0")
const formatters = new Map<string, Intl.DateTimeFormat>()
function formatter(key: string, create: () => Intl.DateTimeFormat) {
  let value = formatters.get(key)
  if (!value) formatters.set(key, (value = create()))
  return value
}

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

function offsetFromFields(date: Date, f: ReturnType<typeof fields>) {
  const asUtc = Date.UTC(f.year, f.month - 1, f.day, f.hour, f.minute, f.second)
  return Math.round((asUtc - Math.floor(date.getTime() / 1000) * 1000) / 60_000)
}

export function zoneOffset(date: Date, timeZone?: string) {
  return offsetFromFields(date, fields(date, timeZone))
}

export function readClock(options: ClockOptions = {}, date = new Date()): ClockReading {
  const { timeZone, locale, hour12, twoDigitHour, seconds } = options
  const time = formatter(
    `time:${timeZone ?? ""}:${locale ?? ""}:${hour12 ?? ""}:${seconds ? 1 : 0}:${twoDigitHour ? 2 : 1}`,
    () =>
      new Intl.DateTimeFormat(locale, {
        timeZone,
        hour: twoDigitHour ? "2-digit" : "numeric",
        minute: "2-digit",
        second: seconds ? "2-digit" : undefined,
        hour12,
      }),
  ).format(date)
  const f = fields(date, timeZone)
  const offsetMinutes = offsetFromFields(date, f)
  const sign = offsetMinutes < 0 ? "-" : "+"
  const datetime = `${f.year}-${pad(f.month)}-${pad(f.day)}T${pad(f.hour)}:${pad(f.minute)}${seconds ? `:${pad(f.second)}` : ""}${sign}${pad(Math.trunc(offsetMinutes / 60))}:${pad(offsetMinutes % 60)}`
  return { time, datetime, offsetMinutes, relativeMinutes: offsetMinutes + date.getTimezoneOffset() }
}

export function describeOffset(minutes: number) {
  if (minutes === 0) return "Same time"
  const hours = Math.floor(Math.abs(minutes) / 60)
  const rest = Math.abs(minutes) % 60
  const span = [hours ? `${hours}h` : "", rest ? `${rest}m` : ""].filter(Boolean).join(" ")
  return `${span} ${minutes > 0 ? "ahead" : "behind"}`
}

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
