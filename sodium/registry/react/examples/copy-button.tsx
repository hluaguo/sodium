import { CopyButton } from "@/components/ui/copy-button"

export function Example() {
  return (
    <div style={{ display: "grid", gap: "0.75rem", justifyItems: "center", minWidth: "0" }}>
      <code style={{ fontFamily: "var(--sd-font-mono)", fontSize: "var(--sd-text-sm)" }}>pnpm install</code>
      <CopyButton text="pnpm install" label="Copy command" />
    </div>
  )
}
