import { useState } from "react"
import { CopyButton } from "@/components/ui/copy-button"

export function Example() {
  const [status, setStatus] = useState("Ready to copy")
  return <div style={{ display: "grid", gap: "0.75rem", justifyItems: "center", minWidth: "0" }}>
    <code style={{ fontFamily: "var(--sd-font-mono)", fontSize: "var(--sd-text-sm)" }}>pnpm install</code>
    <CopyButton text="pnpm install" label="Copy command" onCopy={() => setStatus("Command copied")} />
    <span aria-live="polite" style={{ color: "var(--sd-muted-fg)", fontSize: "var(--sd-text-xs)" }}>{status}</span>
  </div>
}
