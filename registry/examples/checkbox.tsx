import { Checkbox, CheckboxGroup } from "@/components/ui/checkbox"

function Example() {
  return (
    <CheckboxGroup aria-label="Notify me about" defaultValue={["deploys"]}>
      <label>
        <Checkbox parent />
        All notifications
      </label>
      <div style={{ display: "grid", gap: "0.75rem", "padding-inline-start": "1.75rem" }}>
        <label>
          <Checkbox value="deploys" />
          Deploys
        </label>
        <label>
          <Checkbox value="comments" />
          Comments
        </label>
        <label>
          <Checkbox value="mentions" />
          Mentions
        </label>
      </div>
    </CheckboxGroup>
  )
}

export { Example }
