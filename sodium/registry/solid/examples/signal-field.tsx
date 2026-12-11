import { createSignal } from "solid-js"
import { SignalField } from "@/components/ui/signal-field"
import { Button } from "@/components/ui/button"

export function Example() {
  const [paused, setPaused] = createSignal(false)
  return (
    <div style={{ width: "min(100%, 40rem, calc(100vw - 5.5rem))", display: "grid", gap: "1rem" }}>
      <SignalField
        label="Signal stage"
        traceWidth={4}
        paused={paused()}
        onPausedChange={setPaused}
        style={{
          "--sd-signal-strength": 0.34,
          "--sd-signal-speed": 3.75,
          "--sd-signal-peak-start": "58%",
          "--sd-signal-peak-end": "80%",
        }}
      >
        <div
          style={{
            display: "grid",
            "justify-items": "center",
            "text-align": "center",
            padding: "1.5rem 0",
            gap: "1rem",
          }}
        >
          <h2
            data-slot="signal-heading"
            style={{ margin: 0, "font-size": "clamp(1.5rem, 5vw, 2.25rem)", "font-weight": 650 }}
          >
            Signal field
          </h2>
          <Button style={{ width: "8rem" }} onClick={() => setPaused((p) => !p)}>
            {paused() ? "Play field" : "Pause field"}
          </Button>
        </div>
      </SignalField>
    </div>
  )
}
