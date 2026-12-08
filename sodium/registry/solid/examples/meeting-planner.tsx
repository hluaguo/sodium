import { createSignal } from "solid-js"
import { MeetingPlanner, type MeetingSelection, type MeetingWeek } from "@/components/ui/meeting-planner"

const initial: MeetingWeek[] = ["2026-12-07", "2026-12-14"].map((start) => ({
  days: Array.from({ length: 7 }, (_, i) => ({
    date: new Date(Date.parse(start) + i * 86_400_000).toISOString().slice(0, 10),
    slots:
      i >= 5
        ? []
        : ["09:00", "10:00", "11:30", "14:00", "15:00", "16:30"].map((time, t) => ({
            time,
            unavailable: (t + i) % 4 === 2,
          })),
  })),
}))

export function Example() {
  const [weeks, setWeeks] = createSignal(initial)
  const [message, setMessage] = createSignal("")
  const book = ({ date, time }: MeetingSelection) => {
    setWeeks((all) =>
      all.map((week) => ({
        days: week.days.map((day) =>
          day.date === date
            ? { ...day, slots: day.slots.map((slot) => (slot.time === time ? { ...slot, unavailable: true } : slot)) }
            : day,
        ),
      })),
    )
    setMessage("Meeting booked · " + date + " at " + time)
  }
  return (
    <MeetingPlanner
      title="Product sync"
      host="Mina Park"
      duration={30}
      location="Video call"
      timezone="UTC+08:00"
      weeks={weeks()}
      onSchedule={book}
      message={message()}
    />
  )
}
