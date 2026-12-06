import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

function Example() {
  return (
    <form style={{ width: "min(100%, 20rem)" }} onSubmit={(event) => event.preventDefault()}>
      <Field name="handle">
        <FieldLabel>Handle</FieldLabel>
        <Input required minlength={3} placeholder="ada" />
        <FieldDescription>3 characters or more. Shown on your profile.</FieldDescription>
        <FieldError />
      </Field>
    </form>
  )
}

export { Example }
