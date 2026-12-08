import { useState } from "react"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"

const LIMIT = 160

function Example() {
  const [bio, setBio] = useState("Designs calm interfaces for busy teams.")

  return (
    <Field style={{ width: "min(100%, 24rem)" }}>
      <FieldLabel>Bio</FieldLabel>
      <Textarea value={bio} onValueChange={(value) => setBio(value)} maxLength={LIMIT} />
      <FieldDescription style={{ fontFamily: "var(--sd-font-mono)", fontVariantNumeric: "tabular-nums" }}>
        {bio.length} / {LIMIT}
      </FieldDescription>
    </Field>
  )
}

export { Example }
