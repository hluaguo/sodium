import { EffortSelector } from "@/components/ui/effort-selector"

export function Example(props: { disabled?: boolean } = {}) {
  return <div style={{ width: "min(100%, 20rem)", minWidth: 0 }}>
    <div style={{ display: "grid", justifyItems: "center", gap: "0.5rem" }}><EffortSelector disabled={props.disabled} /><span style={{ fontSize: "var(--sd-text-xs)", color: "var(--sd-muted-fg)" }}>Choose how much reasoning to use.</span></div>
  </div>
}
