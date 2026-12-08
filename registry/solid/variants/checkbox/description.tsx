import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"

function Example() {
  return (
    <Field name="terms" style={{ width: "min(100%, 22rem)" }}>
      <Checkbox defaultChecked />
      <FieldLabel>Share usage analytics</FieldLabel>
      <FieldDescription style={{ "padding-inline-start": "1.5rem" }}>
        Anonymous counts of which features run. Never your content.
      </FieldDescription>
    </Field>
  )
}

export { Example }
