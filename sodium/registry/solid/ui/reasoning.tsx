import { createSignal, Show } from "solid-js"
import type { JSX } from "@solidjs/web"
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "./collapsible"
import { ThinkingIndicator } from "./thinking-indicator"
import "./reasoning.css"

export type ReasoningProps = {
  streaming?: boolean
  elapsed?: number
  label?: string
  defaultOpen?: boolean
  children?: JSX.Element
}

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
