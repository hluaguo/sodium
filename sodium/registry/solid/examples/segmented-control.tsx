import { createSignal } from "solid-js"
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control"

const panels: Record<string, string> = {
  overview: "12 active projects",
  activity: "3 updates today",
  settings: "Notifications enabled",
}

export function Example(props: { size?: "xs" | "sm" | "md" | "lg" } = {}) {
  const [view, setView] = createSignal("overview")
  return (
    <div style={{ display: "grid", gap: "1rem", "justify-items": "center", "max-width": "100%" }}>
      <SegmentedControl
        aria-label="View mode"
        size={props.size}
        value={view()}
        onValueChange={(next) => {
          if (next) setView(next)
        }}
      >
        <SegmentedControlItem value="overview">Overview</SegmentedControlItem>
        <SegmentedControlItem value="activity">Activity</SegmentedControlItem>
        <SegmentedControlItem value="settings">Settings</SegmentedControlItem>
      </SegmentedControl>
      <output style={{ color: "var(--sd-muted-fg)", "font-size": "var(--sd-text-sm)" }}>{panels[view()]}</output>
    </div>
  )
}
