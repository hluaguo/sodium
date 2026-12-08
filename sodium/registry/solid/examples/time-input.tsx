import { createSignal } from "solid-js"
import { TimeInput } from "@/components/ui/time-input"

export function Example(props: { size?: "sm" | "md" | "lg"; hourCycle?: 12 | 24 } = {}) {
  const [value, setValue] = createSignal<string | null>("09:30")
  return (
    <div style={{ width: "min(100%, 18rem)", display: "grid", gap: "0.5rem" }}>
      <span style={{ "font-size": "var(--sd-text-sm)", color: "var(--sd-muted-fg)" }}>Daily digest time</span>
      <TimeInput
        aria-label="Daily digest time"
        locale="en-GB"
        size={props.size}
        hourCycle={props.hourCycle ?? 24}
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
