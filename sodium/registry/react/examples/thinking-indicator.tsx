import type { CSSProperties } from "react"
import { ThinkingIndicator, type ThinkingIndicatorProps } from "@/components/ui/thinking-indicator"

export function Example(props: Pick<ThinkingIndicatorProps, "label" | "done" | "variant"> = {}) {
  return (
    <div
      style={
        {
          width: "min(100%, 20rem)",
          containerType: "inline-size",
          "--sd-thinking-indicator-size": "clamp(0.875rem, 6.25cqi, 1.25rem)",
          "--sd-thinking-indicator-min-opacity": "0.61",
          display: "grid",
          gap: "1rem",
          justifyItems: "start",
        } as CSSProperties
      }
    >
      <ThinkingIndicator
        variant={props.variant}
        label={props.label ?? "Searching the codebase"}
        elapsed={12}
        done={props.done}
      />
      <ThinkingIndicator variant={props.variant} elapsed={47} done />
    </div>
  )
}
