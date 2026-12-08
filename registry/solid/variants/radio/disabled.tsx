import { Field, FieldLabel } from "@/components/ui/field"
import { Radio, RadioGroup } from "@/components/ui/radio"

function Example() {
  return (
    <Field>
      <FieldLabel>Region</FieldLabel>
      <RadioGroup defaultValue="eu-central">
        <label>
          <Radio value="us-east" />
          US East
        </label>
        <label>
          <Radio value="eu-central" />
          EU Central
        </label>
        <label>
          <Radio value="ap-south" disabled />
          Asia Pacific (at capacity)
        </label>
      </RadioGroup>
    </Field>
  )
}

export { Example }
