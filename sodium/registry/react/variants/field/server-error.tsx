import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

function Example() {
  return (
    <Field name="handle" invalid style={{ width: "min(100%, 20rem)" }}>
      <FieldLabel>Handle</FieldLabel>
      <Input defaultValue="ada" />
      <FieldError match>That handle is taken. Try ada-lovelace.</FieldError>
    </Field>
  )
}

export { Example }
