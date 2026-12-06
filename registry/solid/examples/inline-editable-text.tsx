import { createSignal } from "solid-js"
import { InlineEditableText } from "@/components/ui/inline-editable-text"

export function Example(props: { disabled?: boolean; placeholder?: string } = {}) {
  const [saved, setSaved] = createSignal("")
  return <div style={{ width: "min(100%, 20rem)", "min-width": "0" }}>
    <div style={{ display: "grid", gap: "0.35rem" }}>
      <InlineEditableText label="Project title" defaultValue="Untitled project" disabled={props.disabled} placeholder={props.placeholder ?? "Add a title"} onCommit={(value) => setSaved(value)} />
      <span style={{ color: "var(--sd-muted-fg)", "font-size": "var(--sd-text-xs)", "padding-inline": "0.65rem" }} aria-live="polite">{saved() ? "Saved: " + saved() : "Click to edit · Enter to save · Esc to cancel"}</span>
    </div>
  </div>
}
