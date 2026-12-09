import { useState } from "react"
import { ShineText } from "@/components/ui/shine-text"
import { Button } from "@/components/ui/button"
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control"

export function Example() {
  const [mode, setMode] = useState<"sweep" | "drift">("sweep")
  const [replay, setReplay] = useState(0)
  return (
    <div
      style={{
        display: "grid",
        gap: "1.5rem",
        textAlign: "center",
        width: "min(100%, 36rem, calc(100vw - 5.5rem))",
        justifyItems: "center",
      }}
    >
      <div style={{ display: "grid", gap: "0.5rem" }}>
        <div style={{ fontSize: "clamp(1.5rem, 5vw, 2.5rem)", fontWeight: 650, lineHeight: 1.15 }}>
          <ShineText as="h1" mode={mode} replayKey={replay}>
            Ship interfaces agents can use
          </ShineText>
        </div>
        <ShineText
          as="p"
          mode="drift"
          style={{ "--sd-shine-contrast": "light-dark(oklch(0.61 0 0), oklch(0.90 0 0))" }}
        >
          Accessible primitives, shared across frameworks.
        </ShineText>
      </div>
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
        <SegmentedControl
          aria-label="Sheen mode"
          value={mode}
          onValueChange={(v) => {
            if (v) setMode(v)
          }}
        >
          <SegmentedControlItem value="sweep">Sweep</SegmentedControlItem>
          <SegmentedControlItem value="drift">Drift</SegmentedControlItem>
        </SegmentedControl>
        <Button variant="outline" onClick={() => setReplay((n) => n + 1)}>
          Replay sheen
        </Button>
      </div>
    </div>
  )
}
