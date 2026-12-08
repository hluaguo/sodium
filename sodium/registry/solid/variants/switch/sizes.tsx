import { Switch } from "@/components/ui/switch"

function Example() {
  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <label>
        <Switch defaultChecked />
        Medium
      </label>
      <label>
        <Switch size="sm" defaultChecked />
        Small
      </label>
    </div>
  )
}

export { Example }
