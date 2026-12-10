import { createSignal } from "solid-js"
import { ReliefField } from "@/components/ui/relief-field"
import { Switch } from "@/components/ui/switch"

export function Example() {
  const [right, setRight] = createSignal(false)
  return (
    <div style={{ width: "min(100%, 40rem)", display: "grid", gap: "1rem" }}>
      <ReliefField light={right() ? "right" : "left"} label="Fluted surface under grazing light">
        <strong>Fold study</strong>
      </ReliefField>
      <label>
        <Switch aria-label="Light from right" checked={right()} onCheckedChange={setRight} />
        Light from right
      </label>
    </div>
  )
}
