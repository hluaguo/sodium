import { Field, FieldLabel } from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"

function Example() {
  return (
    <Field style={{ width: "min(100%, 24rem)" }}>
      <FieldLabel>Commit message</FieldLabel>
      <Textarea autosize={false} rows={4} placeholder="Summarize the change in one line, then explain why." />
    </Field>
  )
}

export { Example }
