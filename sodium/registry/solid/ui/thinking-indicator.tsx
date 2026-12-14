import { For, Show, onSettled } from "solid-js"
import { AnimatedNumber } from "./animated-number"
import { formatElapsed } from "@/lib/sodium-elapsed"
import { mountThinkingMutation, thinkingPhases, type ThinkingPhase } from "@/lib/sodium-thinking-mutation"
import "./thinking-indicator.css"

export type { ThinkingPhase }

export type ThinkingIndicatorProps = {
  variant?: "mutation" | "text"
  phase?: ThinkingPhase
  paused?: boolean
  label?: string
  elapsed?: number
  done?: boolean
  doneLabel?: string
}

function MutationOrb() {
  let canvas!: HTMLCanvasElement
  onSettled(() => mountThinkingMutation(canvas))
  return <canvas ref={canvas} data-sd-thinking-orb="" aria-hidden="true" />
}

export function ThinkingIndicator(props: ThinkingIndicatorProps) {
  const variant = () => props.variant ?? "mutation"
  const text = () =>
    props.done
      ? (props.doneLabel ?? (props.elapsed === undefined ? "Done" : `Thought for ${formatElapsed(props.elapsed)}`))
      : (props.label ?? thinkingPhases[props.phase ?? "thinking"])
  return (
    <span
      data-slot="thinking-indicator"
      data-variant={variant()}
      data-phase={variant() === "mutation" ? (props.phase ?? "thinking") : undefined}
      data-paused={props.paused ? "" : undefined}
      data-state={props.done ? "done" : "active"}
      role="status"
    >
      <Show when={variant() === "mutation"}>
        <MutationOrb />
      </Show>
      <span data-sd-thinking-readable="">{text()}</span>
      <span data-sd-thinking-letters="" aria-hidden="true">
        <For each={Array.from(text())} keyed={false}>
          {(char) => <span>{char()}</span>}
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
