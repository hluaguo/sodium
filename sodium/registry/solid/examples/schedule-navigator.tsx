import { createSignal, createMemo } from "solid-js"
import { ScheduleNavigator, scheduleProgram } from "@/components/ui/schedule-navigator"

const zones = ["Europe/London", "America/New_York", "Asia/Tokyo", "Australia/Sydney", "UTC"]
const sessions = (
  [
    ["opening", 21, 9, 45],
    ["type", 21, 10, 90],
    ["research", 21, 11, 60],
    ["critique", 21, 15, 75],
    ["motion", 22, 9, 60],
    ["access", 22, 11, 75],
    ["labs", 22, 12, 120],
    ["demos", 22, 15, 60],
    ["maps", 23, 10, 90],
    ["panel", 23, 12, 90],
    ["closing", 23, 14, 60],
  ] as const
).map(([id, day, hour, duration]) => {
  const start = Date.UTC(2027, 4, day, hour)
  return { id, start, end: start + duration * 60_000 }
})
const saved = ["type", "motion", "maps"]
export function Example() {
  const [zone, setZone] = createSignal(zones[0])
  const [date, setDate] = createSignal<string>()
  const program = createMemo(() =>
    scheduleProgram(sessions, { zones, timeZone: zone(), locale: "en-US", hour12: false }),
  )
  return (
    <div style={{ width: "min(100%, 18rem)", "min-width": 0 }}>
      <ScheduleNavigator
        program={program()}
        date={date()}
        onDateChange={setDate}
        onTimeZoneChange={setZone}
        saved={saved}
      />
    </div>
  )
}
