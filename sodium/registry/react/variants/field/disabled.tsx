import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

function Example() {
  return (
    <Field name="seats" disabled style={{ width: "min(100%, 20rem)" }}>
      <FieldLabel>Seats</FieldLabel>
      <Input defaultValue="25" />
      <FieldDescription>Managed by your billing admin.</FieldDescription>
    </Field>
  )
}

export { Example }
