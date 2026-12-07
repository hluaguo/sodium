"use client"

import { useState } from "react"
import { StepperCounter } from "@/components/ui/stepper-counter"

export function Example() {
  const [seats, setSeats] = useState(3)
  return <div style={{ width: "min(100%, 18rem)", display: "grid", gap: "1rem" }}>
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem" }}>
      <span style={{ fontWeight: "500" }}>Seats</span>
      <StepperCounter label="Seats" value={seats} min={1} max={20} step={1} onValueChange={setSeats} />
    </div>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
      <span style={{ color: "var(--sd-muted-fg)", fontSize: "var(--sd-text-sm)" }}>Subtotal · $12 / seat</span>
      <output style={{ fontFamily: "var(--sd-font-mono)", fontVariantNumeric: "tabular-nums" }}>${(seats * 12).toFixed(2)}</output>
    </div>
  </div>
}
