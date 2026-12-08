import { createSignal } from "solid-js"
import { DateInput } from "@/components/ui/date-input"

export function Example(props: { size?: "sm" | "md" | "lg" } = {}) {
  const [value, setValue] = createSignal<string | null>("2026-06-15")
  return (
    <div style={{ width: "min(100%, 18rem)", display: "grid", gap: "0.5rem" }}>
      <span style={{ "font-size": "var(--sd-text-sm)", color: "var(--sd-muted-fg)" }}>Target launch date</span>
      <DateInput
        aria-label="Target launch date"
        locale="en-GB"
        size={props.size}
        value={value()}
        onValueChange={setValue}
      />
      <span
        aria-live="polite"
        style={{ "font-family": "var(--sd-font-mono)", "font-size": "var(--sd-text-xs)", color: "var(--sd-muted-fg)" }}
      >
        {value() ?? "—"}
      </span>
    </div>
  )
}
