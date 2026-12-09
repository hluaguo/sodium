import { useState } from "react"
import { FuseUndoButton } from "@/components/ui/fuse-undo-button"
import { Button } from "@/components/ui/button"

export function Example() {
  const [status, setStatus] = useState("Workspace active")
  const [resetKey, setResetKey] = useState(0)
  return (
    <div style={{ display: "grid", gap: "0.75rem", justifyItems: "center", minWidth: "0" }}>
      <FuseUndoButton
        label="Archive workspace"
        committedLabel="Archived"
        resetKey={resetKey}
        onArm={() => setStatus("Archive pending")}
        onCommit={() => setStatus("Workspace archived")}
        onCancel={() => setStatus("Archive cancelled")}
        onReset={() => setStatus("Workspace active")}
      />
      <span aria-live="polite" style={{ color: "var(--sd-muted-fg)", fontSize: "var(--sd-text-xs)" }}>
        {status}
      </span>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => {
          setResetKey((n) => n + 1)
          setStatus("Workspace active")
        }}
      >
        Reset archive
      </Button>
    </div>
  )
}
