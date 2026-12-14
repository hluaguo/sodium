import { createMemo, createSignal, For, Show } from "solid-js"
import { createParts } from "@ui-sdk/solid/primitive"
import { Button } from "./button"
import { StatusGlyph } from "./status-glyph"
import { defineReadout } from "@/lib/sodium-readout"
import { CopyButton } from "./copy-button"
import "./terminal.css"

export type TerminalStatus = "running" | "success" | "error"
const { Root } = createParts(defineReadout("terminal"), { root: "section" })

export type TerminalProps = {
  command: string
  output?: string
  status?: TerminalStatus
  duration?: string
  exitCode?: number
  maxLines?: number
}

export function Terminal(props: TerminalProps) {
  const [expanded, setExpanded] = createSignal(false)
  const status = () => props.status ?? "success"
  const lines = createMemo(() =>
    (props.output ?? "")
      .replace(/\n$/, "")
      .split("\n")
      .filter((line, index, all) => line || all.length > 1),
  )
  const hidden = () => (expanded() ? 0 : Math.max(0, lines().length - (props.maxLines ?? 12)))
  const visible = () => Array.from({ length: lines().length - hidden() }, (_, index) => hidden() + index)
  const meta = () =>
    status() === "running"
      ? "Running"
      : status() === "error"
        ? `exit ${props.exitCode ?? 1}`
        : (props.duration ?? "Done")
  return (
    <Root value={status()} aria-label={`Command: ${props.command}`}>
      <header data-sd-terminal-head="">
        <span data-sd-terminal-prompt="" aria-hidden="true">
          $
        </span>
        <code>{props.command}</code>
        <CopyButton text={props.command} variant="ghost" size="icon" label="Copy command" />
        <span data-sd-terminal-meta="">{meta()}</span>
        <StatusGlyph status={status() === "running" ? "running" : status() === "error" ? "error" : "complete"} />
      </header>
      <Show when={lines().length}>
        <div data-sd-terminal-output="">
          <Show when={hidden() > 0 || expanded()}>
            <Button
              variant="ghost"
              size="sm"
              data-sd-terminal-fold=""
              aria-expanded={expanded() ? "true" : "false"}
              onClick={() => setExpanded((open) => !open)}
            >
              {expanded() ? "Show fewer lines" : `Show ${hidden()} earlier ${hidden() === 1 ? "line" : "lines"}`}
            </Button>
          </Show>
          <pre>
            <For each={visible()}>{(index) => <span data-sd-terminal-line="">{lines()[index] || " "}</span>}</For>
            <Show when={status() === "running"}>
              <span data-sd-terminal-cursor="" aria-hidden="true" />
            </Show>
          </pre>
        </div>
      </Show>
    </Root>
  )
}
