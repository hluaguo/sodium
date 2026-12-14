import { readClock, watchClock } from "@/lib/sodium-clock"

export function showTime(element: HTMLTimeElement, timeZone: string) {
  return watchClock((now) => {
    const reading = readClock({ timeZone }, now)
    element.dateTime = reading.datetime
    element.textContent = reading.time
  })
}
