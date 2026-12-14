"use client"

import { useState } from "react"
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control"

const panels: Record<string, string> = {
  overview: "12 active projects",
  activity: "3 updates today",
  settings: "Notifications enabled",
}

export function Example(props: { size?: "xs" | "sm" | "md" | "lg" } = {}) {
  const [view, setView] = useState("overview")
  return (
    <div style={{ display: "grid", gap: "1rem", justifyItems: "center", maxWidth: "100%" }}>
      <SegmentedControl
        aria-label="View mode"
        size={props.size}
        value={view}
        onValueChange={(next) => {
          if (next) setView(next)
        }}
      >
        <SegmentedControlItem value="overview">Overview</SegmentedControlItem>
        <SegmentedControlItem value="activity">Activity</SegmentedControlItem>
        <SegmentedControlItem value="settings">Settings</SegmentedControlItem>
      </SegmentedControl>
      <output style={{ color: "var(--sd-muted-fg)", fontSize: "var(--sd-text-sm)" }}>{panels[view]}</output>
    </div>
  )
}
