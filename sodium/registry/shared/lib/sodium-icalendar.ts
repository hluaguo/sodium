export type CalendarEvent = {
  uid: string
  title: string
  start: number | Date
  end: number | Date
  location?: string
  description?: string
}

function utc(value: number | Date) {
  const date = new Date(value)
  if (!Number.isFinite(date.getTime()) || date.getUTCFullYear() < 1 || date.getUTCFullYear() > 9999)
    throw new RangeError("A calendar timestamp must be a valid instant in years 1 to 9999.")
  return date.toISOString().replaceAll(/[-:]/g, "").slice(0, 15) + "Z"
}

function text(value: string) {
  return value.replaceAll(/[\\,;]/g, "\\$&").replaceAll(/\r\n?|\n/g, "\\n")
}

function fold(line: string) {
  let result = ""
  let bytes = 0
  for (const character of line) {
    const code = character.codePointAt(0)!
    const width = code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4
    if (bytes + width > 75) {
      result += "\r\n "
      bytes = 1
    }
    result += character
    bytes += width
  }
  return result
}

export function toICalendar(events: readonly CalendarEvent[], stamp: number | Date = Date.now()) {
  if (!events.length) throw new RangeError("A calendar needs at least one event.")
  const created = utc(stamp)
  const ids = new Set<string>()
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Sodium//Calendar//EN"]
  for (const event of events) {
    if (!event.uid.trim() || ids.has(event.uid)) throw new RangeError("Each event needs a unique UID.")
    ids.add(event.uid)
    const start = utc(event.start)
    const end = utc(event.end)
    if (end <= start) throw new RangeError("Each event must end after it starts, to the nearest second.")
    lines.push(
      "BEGIN:VEVENT",
      "UID:" + text(event.uid),
      "DTSTAMP:" + created,
      "DTSTART:" + start,
      "DTEND:" + end,
      "SUMMARY:" + text(event.title),
    )
    if (event.location) lines.push("LOCATION:" + text(event.location))
    if (event.description) lines.push("DESCRIPTION:" + text(event.description))
    lines.push("END:VEVENT")
  }
  lines.push("END:VCALENDAR")
  return lines.map(fold).join("\r\n") + "\r\n"
}
