import { Calendar } from "@/components/ui/calendar"

export function Example() {
  return (
    <Calendar
      aria-label="Travel window"
      mode="range"
      months={2}
      monthFormat="short"
      pageBy="month"
      defaultValue={["2027-06-28", "2027-07-04"]}
      today="2027-06-15"
      showOutsideDays={false}
      locale="en-US"
    />
  )
}
