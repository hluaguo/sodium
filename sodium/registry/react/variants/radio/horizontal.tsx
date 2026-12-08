import { Field, FieldLabel } from "@/components/ui/field"
import { Radio, RadioGroup } from "@/components/ui/radio"

function Example() {
  return (
    <Field>
      <FieldLabel>Billing period</FieldLabel>
      <RadioGroup orientation="horizontal" defaultValue="yearly">
        <label>
          <Radio value="monthly" />
          Monthly
        </label>
        <label>
          <Radio value="yearly" />
          Yearly
        </label>
      </RadioGroup>
    </Field>
  )
}

export { Example }
