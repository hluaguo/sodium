import { Calendar } from "@/components/ui/calendar"

export function Example() {
  return (
    <Calendar
      aria-label="Office days"
      mode="multiple"
      defaultValue={["2027-05-04", "2027-05-06", "2027-05-11", "2027-05-13", "2027-05-18"]}
      today="2027-05-03"
      weekStartsOn={1}
      unavailable={{ weekday: [0, 6] }}
      locale="en-US"
    />
  )
}
