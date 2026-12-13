import { Calendar } from "@/components/ui/calendar"

export function Example() {
  return (
    <Calendar
      aria-label="Studio booking"
      defaultValue="2027-04-08"
      today="2027-04-06"
      min="2027-04-06"
      max="2027-05-21"
      weekStartsOn={1}
      unavailable={[{ weekday: [0, 6] }, { from: "2027-04-14", to: "2027-04-16" }]}
      locale="en-US"
    />
  )
}
