import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"

function Example() {
  return (
    <Field style={{ width: "min(100%, 24rem)" }}>
      <FieldLabel>Release notes</FieldLabel>
      <Textarea placeholder="What changed in this release?" />
      <FieldDescription>Grows as you type, up to 16rem.</FieldDescription>
    </Field>
  )
}

export { Example }
