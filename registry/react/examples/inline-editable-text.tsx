import { useState } from "react"
import { InlineEditableText } from "@/components/ui/inline-editable-text"

export function Example(props: { disabled?: boolean; placeholder?: string } = {}) {
  const [saved, setSaved] = useState("")
  return <div style={{ width: "min(100%, 20rem)", minWidth: 0 }}>
    <div style={{ display: "grid", gap: "0.35rem" }}>
      <InlineEditableText label="Project title" defaultValue="Untitled project" disabled={props.disabled} placeholder={props.placeholder ?? "Add a title"} onCommit={(value) => setSaved(value)} />
      <span style={{ color: "var(--sd-muted-fg)", fontSize: "var(--sd-text-xs)", paddingInline: "0.65rem" }} aria-live="polite">{saved ? "Saved: " + saved : "Click to edit · Enter to save · Esc to cancel"}</span>
    </div>
  </div>
}
