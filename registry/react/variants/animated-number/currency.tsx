import { useState } from "react"
import { AnimatedNumber } from "@/components/ui/animated-number"
import { Button } from "@/components/ui/button"

const balances = [1248.5, 2539.75, 406.25]

function Example() {
  const [index, setIndex] = useState(0)

  return (
    <div style={{ display: "grid", gap: "1rem", justifyItems: "center" }}>
      <span style={{ color: "var(--sd-muted-fg)", fontSize: "var(--sd-text-sm)" }}>Total balance</span>
      <strong style={{ fontSize: "2.5rem", letterSpacing: "-0.04em" }}>
        <AnimatedNumber label="Total balance" value={balances[index]} prefix="$" fractionDigits={2} />
      </strong>
      <Button variant="outline" size="sm" onClick={() => setIndex((i) => (i + 1) % balances.length)}>
        Next account
      </Button>
    </div>
  )
}

export { Example }
