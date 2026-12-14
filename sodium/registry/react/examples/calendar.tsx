import { Calendar } from "@/components/ui/calendar"

export function Example(props: { fixedWeeks?: boolean; disabled?: boolean; showOutsideDays?: boolean } = {}) {
  return (
    <Calendar
      aria-label="Visit dates"
      mode="range"
      defaultValue={["2027-03-09", "2027-03-14"]}
      today="2027-03-04"
      locale="en-US"
      fixedWeeks={props.fixedWeeks ?? true}
      showOutsideDays={props.showOutsideDays ?? true}
      disabled={props.disabled}
    />
  )
}
