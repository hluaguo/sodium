import { createSignal } from "solid-js"
import { AnimatedNumber } from "@/components/ui/animated-number"
import { Button } from "@/components/ui/button"

export function Example(props: { value?: number; fractionDigits?: number } = {}) {
  const [offset, setOffset] = createSignal(0)
  return (
    <div style={{ width: "min(100%, 20rem)", "min-width": "0" }}>
      <div data-sd-example-number="" style={{ display: "grid", gap: "1rem", "justify-items": "center" }}>
        <span style={{ "font-size": "var(--sd-text-sm)", color: "var(--sd-muted-fg)" }}>Processed tokens</span>
        <strong style={{ "font-size": "2.6rem", "letter-spacing": "-0.04em" }}>
          <AnimatedNumber
            label="Processed tokens"
            value={(props.value ?? 1248) + offset()}
            fractionDigits={props.fractionDigits ?? 0}
          />
        </strong>
        <Button variant="outline" size="sm" onClick={() => setOffset((v) => v + 137)}>
          Add tokens
        </Button>
      </div>
    </div>
  )
}
