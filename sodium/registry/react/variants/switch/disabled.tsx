import { Switch } from "@/components/ui/switch"

function Example() {
  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <label>
        <Switch disabled />
        Single sign-on
      </label>
      <label>
        <Switch defaultChecked disabled />
        Audit log
      </label>
    </div>
  )
}

export { Example }
