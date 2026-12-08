import { Field, FieldLabel } from "@/components/ui/field"
import { Radio, RadioGroup } from "@/components/ui/radio"

function Example() {
  return (
    <Field style={{ width: "min(100%, 22rem)" }}>
      <FieldLabel>Deploy strategy</FieldLabel>
      <RadioGroup defaultValue="canary" style={{ gap: "1rem" }}>
        <label style={{ alignItems: "flex-start" }}>
          <Radio value="rolling" style={{ marginTop: "0.25rem" }} />
          <span style={{ display: "grid", gap: "0.25rem" }}>
            <span>Rolling</span>
            <span style={{ color: "var(--sd-muted-fg)", fontSize: "var(--sd-text-sm)" }}>
              Replace instances in batches of 25%.
            </span>
          </span>
        </label>
        <label style={{ alignItems: "flex-start" }}>
          <Radio value="canary" style={{ marginTop: "0.25rem" }} />
          <span style={{ display: "grid", gap: "0.25rem" }}>
            <span>Canary</span>
            <span style={{ color: "var(--sd-muted-fg)", fontSize: "var(--sd-text-sm)" }}>
              Send 5% of traffic first, then everyone.
            </span>
          </span>
        </label>
        <label style={{ alignItems: "flex-start" }}>
          <Radio value="blue-green" style={{ marginTop: "0.25rem" }} />
          <span style={{ display: "grid", gap: "0.25rem" }}>
            <span>Blue-green</span>
            <span style={{ color: "var(--sd-muted-fg)", fontSize: "var(--sd-text-sm)" }}>
              Switch all traffic once the new stack is healthy.
            </span>
          </span>
        </label>
      </RadioGroup>
    </Field>
  )
}

export { Example }
