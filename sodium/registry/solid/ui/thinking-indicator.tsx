import { For, Show } from "solid-js"
import { AnimatedNumber } from "./animated-number"
import { formatElapsed } from "@/lib/sodium-elapsed"
import "./thinking-indicator.css"

export type ThinkingIndicatorProps = {
  label?: string
  elapsed?: number
  done?: boolean
  doneLabel?: string
}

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
