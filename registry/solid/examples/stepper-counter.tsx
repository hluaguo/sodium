import { createSignal } from "solid-js"
import { StepperCounter } from "@/components/ui/stepper-counter"

export function Example() {
  const [seats, setSeats] = createSignal(3)
  return <div style={{ width: "min(100%, 18rem)", display: "grid", gap: "1rem" }}>
    <div style={{ display: "flex", "align-items": "center", "justify-content": "space-between", gap: "0.5rem" }}>
      <span style={{ "font-weight": "500" }}>Seats</span>
      <StepperCounter label="Seats" value={seats()} min={1} max={20} step={1} onValueChange={setSeats} />
    </div>
    <div style={{ display: "flex", "justify-content": "space-between", "align-items": "center", gap: "0.5rem" }}>
      <span style={{ color: "var(--sd-muted-fg)", "font-size": "var(--sd-text-sm)" }}>Subtotal · $12 / seat</span>
      <output style={{ "font-family": "var(--sd-font-mono)", "font-variant-numeric": "tabular-nums" }}>${(seats() * 12).toFixed(2)}</output>
    </div>
  </div>
}
