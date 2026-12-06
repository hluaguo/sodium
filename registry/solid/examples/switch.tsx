import { createSignal } from "solid-js"
import { Switch } from "@/components/ui/switch"

function Example() {
  const [preview, setPreview] = createSignal(true)

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <label>
        <Switch checked={preview()} onCheckedChange={(checked) => setPreview(checked)} />
        Preview deployments
      </label>
      <label>
        <Switch size="sm" defaultChecked />
        Compact mode
      </label>
    </div>
  )
}

export { Example }
