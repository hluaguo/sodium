import { Field, FieldLabel } from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"

function Example() {
  return (
    <div style={{ display: "grid", gap: "1rem", width: "min(100%, 24rem)" }}>
      <Field>
        <FieldLabel>Archived note</FieldLabel>
        <Textarea defaultValue="Rotated the staging keys on Monday." readonly />
      </Field>
      <Field disabled>
        <FieldLabel>Reply</FieldLabel>
        <Textarea placeholder="Replies are closed." />
      </Field>
    </div>
  )
}

export { Example }
