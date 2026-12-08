import { createSignal } from "solid-js"
import { AnimatedNumber } from "@/components/ui/animated-number"
import { Button } from "@/components/ui/button"

const balances = [1248.5, 2539.75, 406.25]

function Example() {
  const [index, setIndex] = createSignal(0)

  return (
    <div style={{ display: "grid", gap: "1rem", "justify-items": "center" }}>
      <span style={{ color: "var(--sd-muted-fg)", "font-size": "var(--sd-text-sm)" }}>Total balance</span>
      <strong style={{ "font-size": "2.5rem", "letter-spacing": "-0.04em" }}>
        <AnimatedNumber label="Total balance" value={balances[index()]} prefix="$" fractionDigits={2} />
      </strong>
      <Button variant="outline" size="sm" onClick={() => setIndex((i) => (i + 1) % balances.length)}>
        Next account
      </Button>
    </div>
  )
}

export { Example }
