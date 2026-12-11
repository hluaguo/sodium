import { Show } from "solid-js"
import type { JSX } from "@solidjs/web"
import { createParts } from "@ui-sdk/solid/primitive"
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "./collapsible"
import { StatusGlyph, type GlyphStatus } from "./status-glyph"
import { defineReadout } from "@/lib/sodium-readout"
import "./tool-call.css"

export type ToolCallStatus = "pending" | "running" | "awaiting" | "complete" | "error" | "denied"
export const toolCallLabels: Record<ToolCallStatus, string> = {
  pending: "Queued",
  running: "Running",
  awaiting: "Needs approval",
  complete: "Done",
  error: "Failed",
  denied: "Denied",
}
const glyph: Record<ToolCallStatus, GlyphStatus> = {
  pending: "pending",
  running: "running",
  awaiting: "waiting",
  complete: "complete",
  error: "error",
  denied: "skipped",
}

const { Root } = createParts(defineReadout("tool-call"), { root: "div" })

export type ToolCallProps = {
  name: string
  detail?: string
  status?: ToolCallStatus
  duration?: string
  input?: string
  output?: string
  defaultOpen?: boolean
}

function Summary(props: ToolCallProps) {
  const status = () => props.status ?? "complete"
  return (
    <>
      <StatusGlyph status={glyph[status()]} />
      <span data-sd-tool-name="">{props.name}</span>
      <Show when={props.detail}>
        <span data-sd-tool-detail="">{props.detail}</span>
      </Show>
      <span data-sd-tool-meta="">
        {status() === "complete" && props.duration ? props.duration : toolCallLabels[status()]}
      </span>
    </>
  )
}

export function ToolCall(props: ToolCallProps) {
  return (
    <Root
      value={props.status ?? "complete"}
      role="group"
      aria-label={props.detail ? `${props.name} ${props.detail}` : props.name}
    >
      <Show
        when={props.input !== undefined || props.output !== undefined || !!props.detail}
        fallback={
          <div data-sd-tool-row="">
            <Summary {...props} />
          </div>
        }
      >
        <Collapsible defaultOpen={props.defaultOpen}>
          <CollapsibleTrigger
            aria-label={
              props.input === undefined && props.output === undefined && props.detail
                ? `${props.name} ${props.detail} details`
                : `${props.name} details`
            }
          >
            <Summary {...props} />
          </CollapsibleTrigger>
          <CollapsiblePanel>
            <div data-sd-tool-io="">
              <Show when={props.detail}>
                <div>
                  <span>Target</span>
                  <pre>{props.detail}</pre>
                </div>
              </Show>
              <Show when={props.input !== undefined}>
                <div>
                  <span>Input</span>
                  <pre>{props.input}</pre>
                </div>
              </Show>
              <Show when={props.output !== undefined}>
                <div data-sd-tool-output="">
                  <span>{props.status === "error" ? "Error" : "Output"}</span>
                  <pre>{props.output}</pre>
                </div>
              </Show>
            </div>
          </CollapsiblePanel>
        </Collapsible>
      </Show>
    </Root>
  )
}

export type ToolCallGroupProps = {
  label: string
  status?: ToolCallStatus
  defaultOpen?: boolean
  children?: JSX.Element
}

export function ToolCallGroup(props: ToolCallGroupProps) {
  return (
    <div data-slot="tool-call-group">
      <Collapsible defaultOpen={props.defaultOpen}>
        <CollapsibleTrigger aria-label={props.label}>
          <StatusGlyph status={glyph[props.status ?? "complete"]} />
          <span data-sd-tool-group-label="">{props.label}</span>
        </CollapsibleTrigger>
        <CollapsiblePanel>{props.children}</CollapsiblePanel>
      </Collapsible>
    </div>
  )
}
