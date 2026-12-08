import { CopyButton } from "@/components/ui/copy-button"

export function Example() {
  return (
    <div style={{ display: "grid", gap: "0.75rem", "justify-items": "center", "min-width": "0" }}>
      <code style={{ "font-family": "var(--sd-font-mono)", "font-size": "var(--sd-text-sm)" }}>pnpm install</code>
      <CopyButton text="pnpm install" label="Copy command" />
    </div>
  )
}
