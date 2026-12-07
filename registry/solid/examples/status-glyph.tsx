import { For } from "solid-js"
import { StatusGlyph, type GlyphStatus } from "@/components/ui/status-glyph"

const statuses: [GlyphStatus, string][] = [
  ["pending", "Pending"], ["running", "Running"], ["waiting", "Needs you"], ["complete", "Complete"], ["error", "Failed"], ["skipped", "Skipped"],
]

export function Example(props: { status?: GlyphStatus } = {}) {
  return <div style={{ display: "grid", gap: "1.5rem", "justify-items": "center" }}>
    <span style={{ display: "flex", "align-items": "center", gap: "0.5rem", "font-weight": "500" }}>
      <StatusGlyph status={props.status ?? "running"} />
      {statuses.find(([status]) => status === (props.status ?? "running"))?.[1]}
    </span>
    <ul style={{ display: "grid", "grid-template-columns": "repeat(3, auto)", gap: "0.75rem 1.5rem", margin: "0", padding: "0", "list-style": "none", "font-size": "var(--sd-text-sm)" }}>
      <For each={statuses}>{([status, label]) =>
        <li style={{ display: "flex", "align-items": "center", gap: "0.5rem" }}><StatusGlyph status={status} />{label}</li>
      }</For>
    </ul>
  </div>
}
