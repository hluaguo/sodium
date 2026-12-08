import { createMemo, createSignal, For } from "solid-js"
import { Collapsible, CollapsibleTrigger, CollapsiblePanel } from "@ui-sdk/solid/collapsible"
import { Toggle } from "./toggle"
import "./disclosure-pill.css"

export type DisclosurePillOption = { id: string; label: string }
export type DisclosurePillProps = {
  label?: string
  options: DisclosurePillOption[]
  value?: string
  defaultValue?: string
  onValueChange?: (id: string) => void
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
}

export function DisclosurePill(props: DisclosurePillProps) {
  const [internal, setInternal] = createSignal<string>()
  const value = createMemo(() => props.value ?? internal() ?? props.defaultValue ?? props.options[0]?.id)
  const selected = createMemo(() => props.options.find((option) => option.id === value()))
  return (
    <div data-slot="disclosure-pill">
      <Collapsible
        open={props.open}
        defaultOpen={props.defaultOpen}
        onOpenChange={(next) => props.onOpenChange?.(next)}
      >
        <CollapsibleTrigger data-sd-disclosure-trigger="">
          <span data-sd-disclosure-name="">{props.label ?? "Workspace"}</span>
          <span data-sd-disclosure-value="">{selected()?.label ?? "Choose"}</span>
          <svg
            data-sd-disclosure-chevron=""
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="m4 6 4 4 4-4" />
          </svg>
        </CollapsibleTrigger>
        <CollapsiblePanel data-sd-disclosure-panel="">
          <div data-sd-disclosure-options="" role="group" aria-label={props.label ?? "Workspace"}>
            <For each={props.options}>
              {(option) => (
                <Toggle
                  size="sm"
                  pressed={value() === option.id}
                  onPressedChange={() => {
                    if (props.value === undefined) setInternal(option.id)
                    props.onValueChange?.(option.id)
                  }}
                >
                  {option.label}
                </Toggle>
              )}
            </For>
          </div>
        </CollapsiblePanel>
      </Collapsible>
    </div>
  )
}
