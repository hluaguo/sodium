import { Checkbox, CheckboxGroup } from "@/components/ui/checkbox"
import { FieldLegend, FieldSet } from "@/components/ui/field"

function Example() {
  return (
    <FieldSet>
      <FieldLegend>Platforms</FieldLegend>
      <CheckboxGroup defaultValue={["web", "ios"]} style={{ "flex-flow": "row wrap", gap: "0.75rem 1.25rem" }}>
        <label>
          <Checkbox value="web" />
          Web
        </label>
        <label>
          <Checkbox value="ios" />
          iOS
        </label>
        <label>
          <Checkbox value="android" />
          Android
        </label>
        <label>
          <Checkbox value="desktop" />
          Desktop
        </label>
      </CheckboxGroup>
    </FieldSet>
  )
}

export { Example }
