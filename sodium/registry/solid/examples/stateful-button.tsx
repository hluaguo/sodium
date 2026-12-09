import { createSignal } from "solid-js"
import { StatefulButton, type ActionState } from "@/components/ui/stateful-button"
import { Button } from "@/components/ui/button"

export function Example() {
  const [state, setState] = createSignal<ActionState>("idle")
  let version = 0
  const choose = (next: ActionState) => {
    version++
    setState(next)
  }
  return (
    <div style={{ display: "grid", gap: "0.75rem", "justify-items": "center", "min-width": "0" }}>
      <StatefulButton
        label="Deploy release"
        loadingLabel="Deploying…"
        successLabel="Deployed"
        errorLabel="Deploy failed"
        state={state()}
        onAction={async () => {
          const attempt = ++version
          setState("loading")
          await new Promise<void>((resolve) => setTimeout(resolve, 900))
          if (attempt === version) setState("success")
        }}
      />
      <div style={{ display: "flex", gap: "0.5rem", "flex-wrap": "wrap", "justify-content": "center" }}>
        <Button variant="outline" size="sm" onClick={() => choose("idle")}>
          Idle
        </Button>
        <Button variant="outline" size="sm" onClick={() => choose("loading")}>
          Loading
        </Button>
        <Button variant="outline" size="sm" onClick={() => choose("success")}>
          Success
        </Button>
        <Button variant="outline" size="sm" onClick={() => choose("error")}>
          Error
        </Button>
      </div>
    </div>
  )
}
