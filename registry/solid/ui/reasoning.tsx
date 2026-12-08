import { createSignal, Show } from "solid-js"
import type { JSX } from "@solidjs/web"
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "./collapsible"
import { ThinkingIndicator } from "./thinking-indicator"
import "./reasoning.css"

export type ReasoningProps = {
  /** The model is still thinking: the panel opens on its own and the label breathes. */
  streaming?: boolean
  /** Seconds spent thinking, shown as "Thought for 12s" once done. */
  elapsed?: number
  /** Label while streaming. Defaults to "Thinking". */
  label?: string
  /** Open before any streaming starts. */
  defaultOpen?: boolean
  children?: JSX.Element
}

/**
 * A model's thinking, folded away. It opens while the model streams and folds
 * when it finishes; once someone opens or closes it, their choice sticks.
 */
export function Reasoning(props: ReasoningProps) {
  const [choice, setChoice] = createSignal<boolean | undefined>(undefined)
  const open = () => choice() ?? (!!props.streaming || !!props.defaultOpen)
  return (
    <div data-slot="reasoning" data-streaming={props.streaming ? "" : undefined}>
      <Collapsible open={open()} onOpenChange={(next) => setChoice(next)}>
        <CollapsibleTrigger aria-label="Reasoning">
          <ThinkingIndicator
            label={props.label}
            elapsed={props.elapsed}
            done={!props.streaming}
            doneLabel={props.elapsed === undefined ? "Reasoning" : undefined}
          />
        </CollapsibleTrigger>
        <CollapsiblePanel>
          <div data-sd-reasoning-body="">
            {props.children}
            <Show when={props.streaming}>
              <span data-sd-reasoning-caret="" aria-hidden="true" />
            </Show>
          </div>
        </CollapsiblePanel>
      </Collapsible>
    </div>
  )
}
