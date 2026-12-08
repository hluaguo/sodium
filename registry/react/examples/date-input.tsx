import { useState } from "react"
import { DateInput } from "@/components/ui/date-input"

export function Example(props: { size?: "sm" | "md" | "lg" } = {}) {
  const [value, setValue] = useState<string | null>("2026-06-15")
  return (
    <div style={{ width: "min(100%, 18rem)", display: "grid", gap: "0.5rem" }}>
      <span style={{ fontSize: "var(--sd-text-sm)", color: "var(--sd-muted-fg)" }}>Target launch date</span>
      <DateInput
        aria-label="Target launch date"
        locale="en-GB"
        size={props.size}
        value={value}
        onValueChange={setValue}
      />
      <span
        aria-live="polite"
        style={{ fontFamily: "var(--sd-font-mono)", fontSize: "var(--sd-text-xs)", color: "var(--sd-muted-fg)" }}
      >
        {value ?? "—"}
      </span>
    </div>
  )
}
