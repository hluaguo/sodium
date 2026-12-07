import { StatusGlyph, type GlyphStatus } from "@/components/ui/status-glyph"

const statuses: [GlyphStatus, string][] = [
  ["pending", "Pending"], ["running", "Running"], ["waiting", "Needs you"], ["complete", "Complete"], ["error", "Failed"], ["skipped", "Skipped"],
]

export function Example(props: { status?: GlyphStatus } = {}) {
  return <div style={{ display: "grid", gap: "1.5rem", justifyItems: "center" }}>
    <span style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontWeight: 500 }}>
      <StatusGlyph status={props.status ?? "running"} />
      {statuses.find(([status]) => status === (props.status ?? "running"))?.[1]}
    </span>
    <ul style={{ display: "grid", gridTemplateColumns: "repeat(3, auto)", gap: "0.75rem 1.5rem", margin: 0, padding: 0, listStyle: "none", fontSize: "var(--sd-text-sm)" }}>
      {statuses.map(([status, label]) =>
        <li key={status} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}><StatusGlyph status={status} />{label}</li>)}
    </ul>
  </div>
}
