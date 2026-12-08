import { createSignal } from "solid-js"
import { MagneticAction } from "@/components/ui/magnetic-action"

export function Example() {
  const [status, setStatus] = createSignal("Choose an action")
  return (
    <div style={{ display: "grid", gap: "0.75rem", "justify-items": "center", "min-width": "0" }}>
      <div style={{ display: "flex", gap: "0.5rem", "flex-wrap": "wrap", "justify-content": "center" }}>
        <MagneticAction label="Open" onAction={() => setStatus("Opened")} />
        <MagneticAction label="Share" variant="secondary" onAction={() => setStatus("Shared")} />
        <MagneticAction label="Save" variant="primary" onAction={() => setStatus("Saved")} />
      </div>
      <span aria-live="polite" style={{ color: "var(--sd-muted-fg)", "font-size": "var(--sd-text-xs)" }}>
        {status()}
      </span>
    </div>
  )
}
