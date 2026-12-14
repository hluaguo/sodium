import type { Values } from "../lib/playground-data"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"

export function FieldDemo(props: { v: Values }) {
  return (
    <form style={{ width: "min(100%, 18rem)" }} onSubmit={(e) => e.preventDefault()}>
      <Field invalid={props.v.invalid}>
        <FieldLabel>{props.v.label}</FieldLabel>
        <Input placeholder="ada" />
        <FieldDescription>{props.v.description}</FieldDescription>
        <FieldError>{props.v.invalid ? "That handle is taken." : undefined}</FieldError>
      </Field>
    </form>
  )
}

export function TextareaDemo(props: { v: Values }) {
  return (
    <div style={{ width: "min(100%, 22rem)" }}>
      <Textarea
        aria-label="Release notes"
        placeholder={props.v.placeholder}
        autosize={props.v.autosize}
        disabled={props.v.disabled}
      />
    </div>
  )
}
