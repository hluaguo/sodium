import { createSignal } from "solid-js"
import { ShineText } from "@/components/ui/shine-text"
import { Button } from "@/components/ui/button"
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control"

export function Example() {
  const [mode, setMode] = createSignal<"sweep" | "drift">("sweep")
  const [replay, setReplay] = createSignal(0)
  return (
    <div
      style={{
        display: "grid",
        gap: "1.5rem",
        "text-align": "center",
        width: "min(100%, 36rem, calc(100vw - 5.5rem))",
        "justify-items": "center",
      }}
    >
      <div style={{ display: "grid", gap: "0.5rem" }}>
        <div style={{ "font-size": "clamp(1.5rem, 5vw, 2.5rem)", "font-weight": 650, "line-height": 1.15 }}>
          <ShineText as="h1" mode={mode()} replayKey={replay()}>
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
      <div style={{ display: "flex", gap: "0.5rem", "flex-wrap": "wrap" }}>
        <SegmentedControl
          aria-label="Sheen mode"
          value={mode()}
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
