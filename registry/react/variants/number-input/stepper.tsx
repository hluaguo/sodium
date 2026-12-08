import { useState } from "react"
import { AnimatedNumber } from "@/components/ui/animated-number"
import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
} from "@/components/ui/number-input"

const PRICE = 12

function Example() {
  const [seats, setSeats] = useState<number | null>(3)

  return (
    <div style={{ display: "grid", gap: "1rem", width: "min(100%, 18rem)" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem" }}>
        <span id="seats-label" style={{ fontWeight: "500" }}>
          Seats
        </span>
        <NumberInput
          value={seats}
          onValueChange={(value) => setSeats(value)}
          min={1}
          max={20}
          style={{ width: "8rem" }}
        >
          <NumberInputGroup>
            <NumberInputDecrement aria-label="Remove a seat">−</NumberInputDecrement>
            <NumberInputControl aria-labelledby="seats-label" />
            <NumberInputIncrement aria-label="Add a seat">+</NumberInputIncrement>
          </NumberInputGroup>
        </NumberInput>
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem" }}>
        <span style={{ color: "var(--sd-muted-fg)", fontSize: "var(--sd-text-sm)" }}>Monthly · ${PRICE} per seat</span>
        <AnimatedNumber label="Monthly total" value={(seats ?? 0) * PRICE} prefix="$" fractionDigits={2} />
      </div>
    </div>
  )
}

export { Example }
