import { ThinkingIndicator } from "@/components/ui/thinking-indicator"

export function Example(props: { done?: boolean; label?: string } = {}) {
  return (
    <div
      style={{
        width: "min(100%, 20rem)",
        "--sd-thinking-indicator-size": "1.25rem",
        "--sd-thinking-indicator-min-opacity": "0.61",
        display: "grid",
        gap: "1rem",
        "justify-items": "start",
      }}
    >
      <ThinkingIndicator label={props.label ?? "Searching the codebase"} elapsed={12} done={props.done} />
      <ThinkingIndicator elapsed={47} done />
    </div>
  )
}
