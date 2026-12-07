import { createSignal } from "solid-js"
import { CopyButton } from "@/components/ui/copy-button"

export function Example() {
  const [status, setStatus] = createSignal("Ready to copy")
  return <div style={{ display: "grid", gap: "0.75rem", "justify-items": "center", "min-width": "0" }}>
    <code style={{ "font-family": "var(--sd-font-mono)", "font-size": "var(--sd-text-sm)" }}>pnpm install</code>
    <CopyButton text="pnpm install" label="Copy command" onCopy={() => setStatus("Command copied")} />
    <span aria-live="polite" style={{ color: "var(--sd-muted-fg)", "font-size": "var(--sd-text-xs)" }}>{status()}</span>
  </div>
}
