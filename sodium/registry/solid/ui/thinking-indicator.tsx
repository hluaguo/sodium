import { For, Show } from "solid-js"
import { AnimatedNumber } from "./animated-number"
import { formatElapsed } from "@/lib/sodium-elapsed"
import "./thinking-indicator.css"

export type ThinkingIndicatorProps = {
  /** What the agent is doing. Defaults to "Thinking". */
  label?: string
  /** Seconds so far. Rolls while active and is folded into the done label. */
  elapsed?: number
  /** Work finished: the wave settles and the label becomes `doneLabel`. */
  done?: boolean
  /** Defaults to "Thought for 12s" when `elapsed` is set, otherwise "Done". */
  doneLabel?: string
}

/** A live label whose letters breathe in a left-to-right wave while an agent works. */
export function ThinkingIndicator(props: ThinkingIndicatorProps) {
  const text = () =>
    props.done
      ? (props.doneLabel ?? (props.elapsed === undefined ? "Done" : `Thought for ${formatElapsed(props.elapsed)}`))
      : (props.label ?? "Thinking")
  return (
    <span data-slot="thinking-indicator" data-state={props.done ? "done" : "active"} role="status">
      <span data-sd-thinking-readable="">{text()}</span>
      <span data-sd-thinking-letters="" aria-hidden="true">
        <For each={Array.from(text())} keyed={false}>
          {(char) => <span>{char() === " " ? " " : char()}</span>}
        </For>
      </span>
      <Show when={!props.done && props.elapsed !== undefined}>
        <span data-sd-thinking-time="" aria-hidden="true">
          <AnimatedNumber value={Math.round(props.elapsed ?? 0)} suffix="s" />
        </span>
      </Show>
    </span>
  )
}
