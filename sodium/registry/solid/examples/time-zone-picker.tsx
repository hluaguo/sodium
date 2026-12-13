import { createSignal } from "solid-js"
import { TimeZonePicker } from "@/components/ui/time-zone-picker"

const zones = [
  "America/Los_Angeles",
  "America/New_York",
  "UTC",
  "Europe/London",
  "Europe/Paris",
  "Asia/Kolkata",
  "Asia/Kathmandu",
  "Asia/Hong_Kong",
  "Asia/Tokyo",
  "Australia/Sydney",
]
const start = Date.parse("2027-05-21T15:00:00Z")

export function Example(props: { disabled?: boolean; hour12?: boolean } = {}) {
  const [zone, setZone] = createSignal<string | null>("America/New_York")
  const display = () =>
    zone()
      ? new Intl.DateTimeFormat("en-US", {
          timeZone: zone()!,
          weekday: "short",
          month: "short",
          day: "numeric",
          hour: "numeric",
          minute: "2-digit",
          hour12: props.hour12 ?? false,
        }).format(start)
      : "Choose a time zone"
  return (
    <div
      style={{
        display: "grid",
        gap: "0.75rem",
        width: "min(100%, 19rem)",
        "min-width": "0",
        "font-size": "var(--sd-text-sm)",
      }}
    >
      <strong>Opening keynote</strong>
      <TimeZonePicker
        zones={zones}
        at={start}
        locale="en-US"
        hour12={props.hour12 ?? false}
        value={zone()}
        disabled={props.disabled}
        onValueChange={setZone}
      />
      <output style={{ color: "var(--sd-muted-fg)", "font-variant-numeric": "tabular-nums" }}>{display()}</output>
    </div>
  )
}
