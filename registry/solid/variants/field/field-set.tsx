import { Field, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

function Example() {
  return (
    <FieldSet style={{ width: "min(100%, 24rem)" }}>
      <FieldLegend>Shipping address</FieldLegend>
      <FieldDescription>Where we send hardware keys.</FieldDescription>
      <FieldGroup>
        <Field name="street">
          <FieldLabel>Street address</FieldLabel>
          <Input autocomplete="street-address" />
        </Field>
        <div style={{ display: "grid", "grid-template-columns": "minmax(0, 1fr) 7rem", gap: "0.75rem" }}>
          <Field name="city">
            <FieldLabel>City</FieldLabel>
            <Input autocomplete="address-level2" />
          </Field>
          <Field name="postal-code">
            <FieldLabel>Postal code</FieldLabel>
            <Input autocomplete="postal-code" />
          </Field>
        </div>
      </FieldGroup>
    </FieldSet>
  )
}

export { Example }
