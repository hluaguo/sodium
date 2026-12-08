import { createSignal, Show } from "solid-js"
import { Suggestions } from "@/components/ui/suggestions"

export function Example() {
  const [sent, setSent] = createSignal("")
  return (
    <div style={{ display: "grid", gap: "0.75rem", width: "min(100%, 30rem)", "min-width": "0" }}>
      <Suggestions
        label="Follow-ups"
        onSelect={setSent}
        items={["Add a test for the idle timeout", "Explain the renewal margin", "Open a pull request"]}
      />
      <Show when={sent()}>
        <span style={{ color: "var(--sd-muted-fg)", "font-size": "var(--sd-text-xs)" }}>Sent: {sent()}</span>
      </Show>
    </div>
  )
}
