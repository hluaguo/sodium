import { Checkbox } from "@/components/ui/checkbox"

function Example() {
  return (
    <div style={{ display: "grid", gap: "0.75rem" }}>
      <label>
        <Checkbox />
        Unchecked
      </label>
      <label>
        <Checkbox defaultChecked />
        Checked
      </label>
      <label>
        <Checkbox defaultChecked="indeterminate" />
        Indeterminate
      </label>
      <label>
        <Checkbox disabled />
        Disabled
      </label>
      <label>
        <Checkbox defaultChecked disabled />
        Disabled and checked
      </label>
    </div>
  )
}

export { Example }
