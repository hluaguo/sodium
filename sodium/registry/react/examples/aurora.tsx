import { useState } from "react"
import { Aurora } from "@/components/ui/aurora"
import { Button } from "@/components/ui/button"
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control"
export function Example() {
  const [paused, setPaused] = useState(false)
  const [intensity, setIntensity] = useState<"subtle" | "medium">("medium")
  return (
    <div style={{ width: "min(100%, 40rem, calc(100vw - 5.5rem))", display: "grid", gap: "1rem" }}>
      <Aurora
        label="Ambient hero"
        edge="top"
        style={{ "--sd-aurora-speed": 5, "--sd-aurora-travel": "24%" }}
        paused={paused}
        onPausedChange={setPaused}
        intensity={intensity}
      >
        <div style={{ display: "grid", gap: "1rem", justifyItems: "center", textAlign: "center", padding: "2rem 0" }}>
          <h2
            data-slot="aurora-heading"
            style={{ margin: 0, fontSize: "clamp(1.5rem, 5vw, 2.25rem)", fontWeight: 650 }}
          >
            Build with Sodium
          </h2>
          <span>Composable UI for people and agents.</span>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", justifyContent: "center" }}>
            <Button>Explore registry</Button>
            <Button variant="outline">View documentation</Button>
          </div>
        </div>
      </Aurora>
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
        <Button variant="outline" onClick={() => setPaused((p) => !p)}>
          {paused ? "Play aurora" : "Pause aurora"}
        </Button>
        <SegmentedControl
          aria-label="Aurora intensity"
          value={intensity}
          onValueChange={(v) => {
            if (v) setIntensity(v)
          }}
        >
          <SegmentedControlItem value="subtle">Subtle</SegmentedControlItem>
          <SegmentedControlItem value="medium">Medium</SegmentedControlItem>
        </SegmentedControl>
      </div>
    </div>
  )
}
