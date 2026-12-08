import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Switch } from "@/components/ui/switch"

function Example() {
  return (
    <div style={{ display: "grid", gap: "1.25rem", width: "min(100%, 24rem)" }}>
      <Field name="digest" style={{ "justify-content": "space-between" }}>
        <FieldLabel>Weekly digest</FieldLabel>
        <Switch defaultChecked />
        <FieldDescription>A Monday summary of deploys and incidents.</FieldDescription>
      </Field>
      <Field name="mentions" style={{ "justify-content": "space-between" }}>
        <FieldLabel>Mentions</FieldLabel>
        <Switch defaultChecked />
        <FieldDescription>Email me when someone mentions me.</FieldDescription>
      </Field>
      <Field name="marketing" style={{ "justify-content": "space-between" }}>
        <FieldLabel>Product news</FieldLabel>
        <Switch />
        <FieldDescription>New components and blocks, once a month.</FieldDescription>
      </Field>
    </div>
  )
}

export { Example }
