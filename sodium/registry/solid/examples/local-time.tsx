import { LocalTime } from "@/components/ui/local-time"

export function Example(props: { offset?: "hover" | "always" | "none"; hour12?: boolean } = {}) {
  return (
    <div style={{ display: "grid", gap: "0.75rem", "justify-items": "start" }}>
      <LocalTime timeZone="Europe/London" city="London" offset={props.offset} hour12={props.hour12} />
      <LocalTime timeZone="Asia/Tokyo" city="Tokyo" offset={props.offset} hour12={props.hour12} />
      <LocalTime timeZone="America/New_York" city="New York" offset={props.offset} hour12={props.hour12} />
    </div>
  )
}
