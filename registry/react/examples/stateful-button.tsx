import { useState } from "react"
import { StatefulButton, type ActionState } from "@/components/ui/stateful-button"
import { Button } from "@/components/ui/button"

export function Example() {
  const [state, setState] = useState<ActionState>("idle")
  return (
    <div style={{ display: "grid", gap: "0.75rem", justifyItems: "center", minWidth: "0" }}>
      <StatefulButton
        label="Deploy release"
        loadingLabel="Deploying…"
        successLabel="Deployed"
        errorLabel="Deploy failed"
        state={state}
        onAction={() => {
          setState("loading")
        }}
      />
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", justifyContent: "center" }}>
        <Button variant="outline" size="sm" onClick={() => setState("idle")}>
          Idle
        </Button>
        <Button variant="outline" size="sm" onClick={() => setState("loading")}>
          Loading
        </Button>
        <Button variant="outline" size="sm" onClick={() => setState("success")}>
          Success
        </Button>
        <Button variant="outline" size="sm" onClick={() => setState("error")}>
          Error
        </Button>
      </div>
    </div>
  )
}
