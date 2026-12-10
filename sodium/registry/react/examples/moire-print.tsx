import { useState } from "react"
import { MoirePrint } from "@/components/ui/moire-print"
import { Switch } from "@/components/ui/switch"

export function Example() {
  const [separated, setSeparated] = useState(true)
  return (
    <div style={{ width: "min(100%, 36rem)", display: "grid", gap: "1rem" }}>
      <MoirePrint separated={separated} />
      <label style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
        <Switch aria-label="Separate plates" checked={separated} onCheckedChange={setSeparated} />
        Separate plates
      </label>
    </div>
  )
}
