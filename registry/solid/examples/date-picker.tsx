import {
  DatePicker,
  DatePickerContent,
  DatePickerHint,
  DatePickerInput,
  DatePickerTrigger,
} from "@/components/ui/date-picker"

function Example(props: { disabled?: boolean; fixedWeeks?: boolean } = {}) {
  return (
    <div style={{ width: "min(100%, 18rem)", display: "grid", gap: "0.5rem" }}>
      <span style={{ "font-size": "var(--sd-text-sm)", color: "var(--sd-muted-fg)" }}>Release date</span>
      <DatePicker
        defaultValue="2026-12-08"
        today="2026-12-06"
        locale="en-US"
        fixedWeeks={props.fixedWeeks ?? true}
        disabled={props.disabled}
      >
        <div data-sd-date-field="">
          <DatePickerInput aria-label="Release date" />
          <DatePickerTrigger aria-label="Choose release date" />
        </div>
        <DatePickerHint />
        <DatePickerContent sideOffset={6} />
      </DatePicker>
    </div>
  )
}

export { Example }
