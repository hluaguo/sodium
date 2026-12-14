"use client"
import { AnimatedNumber } from "./animated-number"
import { formatElapsed } from "@/lib/sodium-elapsed"
import { mountThinkingMutation, thinkingPhases, type ThinkingPhase } from "@/lib/sodium-thinking-mutation"
import "./thinking-indicator.css"

export type { ThinkingPhase }

export type ThinkingIndicatorProps = {
  variant?: "text" | "mutation"
  phase?: ThinkingPhase
  paused?: boolean
  label?: string
  elapsed?: number
  done?: boolean
  doneLabel?: string
}

export function ThinkingIndicator(props: ThinkingIndicatorProps) {
  const text = props.done
    ? (props.doneLabel ?? (props.elapsed === undefined ? "Done" : `Thought for ${formatElapsed(props.elapsed)}`))
    : (props.label ?? thinkingPhases[props.phase ?? "thinking"])
  return (
    <span
      data-slot="thinking-indicator"
      data-variant={props.variant ?? "text"}
      data-phase={props.variant === "mutation" ? (props.phase ?? "thinking") : undefined}
      data-paused={props.paused ? "" : undefined}
      data-state={props.done ? "done" : "active"}
      role="status"
    >
      {props.variant === "mutation" && (
        <canvas ref={mountThinkingMutation} data-sd-thinking-orb="" aria-hidden="true" />
      )}
      <span data-sd-thinking-readable="">{text}</span>
      <span data-sd-thinking-letters="" aria-hidden="true">
        {Array.from(text).map((char, index) => (
          <span key={index}>{char}</span>
        ))}
      </span>
      {!props.done && props.elapsed !== undefined ? (
        <span data-sd-thinking-time="" aria-hidden="true">
          <AnimatedNumber value={Math.round(props.elapsed)} suffix="s" />
        </span>
      ) : null}
    </span>
  )
}
