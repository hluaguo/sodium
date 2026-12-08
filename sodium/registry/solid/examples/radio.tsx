import { Field, FieldLabel } from "@/components/ui/field"
import { Radio, RadioGroup } from "@/components/ui/radio"

function Example() {
  return (
    <Field>
      <FieldLabel>Plan</FieldLabel>
      <RadioGroup defaultValue="pro">
        <label>
          <Radio value="hobby" />
          Hobby
        </label>
        <label>
          <Radio value="pro" />
          Pro
        </label>
        <label>
          <Radio value="enterprise" />
          Enterprise
        </label>
      </RadioGroup>
    </Field>
  )
}

export { Example }
