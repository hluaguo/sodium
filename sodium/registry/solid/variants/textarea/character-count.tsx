import { createSignal } from "solid-js"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"

const LIMIT = 160

function Example() {
  const [bio, setBio] = createSignal("Designs calm interfaces for busy teams.")

  return (
    <Field style={{ width: "min(100%, 24rem)" }}>
      <FieldLabel>Bio</FieldLabel>
      <Textarea value={bio()} onValueChange={(value) => setBio(value)} maxlength={LIMIT} />
      <FieldDescription style={{ "font-family": "var(--sd-font-mono)", "font-variant-numeric": "tabular-nums" }}>
        {bio().length} / {LIMIT}
      </FieldDescription>
    </Field>
  )
}

export { Example }
