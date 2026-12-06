import { Separator } from "@/components/ui/separator"

function Example() {
  return (
    <div style={{ width: "min(100%, 18rem)", fontSize: "0.875rem" }}>
      <strong>Sodium</strong>
      <p style={{ margin: "0.25rem 0 0.75rem", color: "var(--sd-muted-fg)" }}>Components for React and Solid.</p>
      <Separator />
      <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", marginTop: "0.75rem" }}>
        <span>Docs</span>
        <Separator orientation="vertical" />
        <span>Components</span>
        <Separator orientation="vertical" />
        <span>Agents</span>
      </div>
    </div>
  )
}

export { Example }
