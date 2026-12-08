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
  /** The tool's name, shown in mono. */
  name: string
  /** What it acted on: a path, a query, a command. Truncates first. */
  detail?: string
  status?: ToolCallStatus
  /** Shown once complete, like "120ms". */
  duration?: string
  /** Arguments and result. With either, the row opens to show them. */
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

/** One tool invocation: a quiet row with a live status that opens to its input and output. */
export function ToolCall(props: ToolCallProps) {
  return (
    <Root
      value={props.status ?? "complete"}
      role="group"
      aria-label={props.detail ? `${props.name} ${props.detail}` : props.name}
    >
      <Show
        when={props.input !== undefined || props.output !== undefined}
        fallback={
          <div data-sd-tool-row="">
            <Summary {...props} />
          </div>
        }
      >
        <Collapsible defaultOpen={props.defaultOpen}>
          <CollapsibleTrigger aria-label={`${props.name} details`}>
            <Summary {...props} />
          </CollapsibleTrigger>
          <CollapsiblePanel>
            <div data-sd-tool-io="">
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
  /** A summary of the calls, like "Read 4 files". */
  label: string
  status?: ToolCallStatus
  defaultOpen?: boolean
  children?: JSX.Element
}

/** Consecutive tool calls folded into one line, unfolding with a short stagger. */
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
