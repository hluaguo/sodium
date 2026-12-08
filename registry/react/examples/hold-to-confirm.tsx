import { useState } from "react"
import { HoldToConfirm } from "@/components/ui/hold-to-confirm"

export function Example(props: { variant?: "danger" | "neutral"; disabled?: boolean } = {}) {
  const [confirmed, setConfirmed] = useState(0)
  return (
    <div style={{ width: "min(100%, 20rem)", minWidth: 0 }}>
      <div style={{ display: "grid", gap: "0.65rem", justifyItems: "center" }}>
        <HoldToConfirm
          variant={props.variant ?? "danger"}
          disabled={props.disabled}
          label="Hold to archive"
          confirmedLabel="Archived"
          onConfirm={() => setConfirmed((n) => n + 1)}
        />
        <span style={{ color: "var(--sd-muted-fg)", fontSize: "var(--sd-text-xs)" }} aria-live="polite">
          {confirmed ? "Archived in this demo · " + confirmed : "Hold for a moment, or release to cancel."}
        </span>
      </div>
    </div>
  )
}
