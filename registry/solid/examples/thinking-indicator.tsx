import { ThinkingIndicator } from "@/components/ui/thinking-indicator"

export function Example(props: { done?: boolean; label?: string } = {}) {
  return (
    <div style={{ display: "grid", gap: "1rem", "justify-items": "start" }}>
      <ThinkingIndicator label={props.label ?? "Searching the codebase"} elapsed={12} done={props.done} />
      <ThinkingIndicator elapsed={47} done />
    </div>
  )
}
