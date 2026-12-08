import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

function Example() {
  return (
    <form
      style={{ display: "grid", gap: "1rem", width: "min(100%, 20rem)" }}
      onSubmit={(event) => event.preventDefault()}
    >
      <Field name="email">
        <FieldLabel>Work email</FieldLabel>
        <Input type="email" required placeholder="ada@company.com" />
        <FieldDescription>We send the invite here.</FieldDescription>
        <FieldError match="valueMissing">Enter your work email.</FieldError>
        <FieldError match="typeMismatch">Enter an email like ada@company.com.</FieldError>
      </Field>
      <Button type="submit">Send invite</Button>
    </form>
  )
}

export { Example }
