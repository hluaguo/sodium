import { useState } from "react"
import { Switch } from "@/components/ui/switch"

function Example() {
  const [preview, setPreview] = useState(true)

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <label>
        <Switch checked={preview} onCheckedChange={(checked) => setPreview(checked)} />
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
