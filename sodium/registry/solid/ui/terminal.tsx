import { createMemo, createSignal, For, onSettled, Show } from "solid-js"
import { createParts } from "@ui-sdk/solid/primitive"
import { Button } from "./button"
import { StatusGlyph } from "./status-glyph"
import { defineReadout } from "@/lib/sodium-readout"
import "./terminal.css"

export type TerminalStatus = "running" | "success" | "error"
const { Root } = createParts(defineReadout("terminal"), { root: "section" })

export type TerminalProps = {
  /** The command that ran, shown after a prompt. */
  command: string
  /** Output so far. Stream by passing a longer string. */
  output?: string
  status?: TerminalStatus
  /** Shown once finished, like "4.2s". */
  duration?: string
  exitCode?: number
  /** Lines shown before the earlier ones fold away. Defaults to 12. */
  maxLines?: number
}

/**
 * A command and its output. New lines fade in at the bottom, earlier ones
 * fold away, and the exit status settles in the header.
 */
export function Terminal(props: TerminalProps) {
  const [expanded, setExpanded] = createSignal(false)
  const [copied, setCopied] = createSignal(false)
  let timer: ReturnType<typeof setTimeout> | undefined
  onSettled(() => () => clearTimeout(timer))
  const status = () => props.status ?? "success"
  const lines = createMemo(() =>
    (props.output ?? "")
      .replace(/\n$/, "")
      .split("\n")
      .filter((line, index, all) => line || all.length > 1),
  )
  const hidden = () => (expanded() ? 0 : Math.max(0, lines().length - (props.maxLines ?? 12)))
  // Keyed by absolute line number, so only genuinely new lines fade in.
  const visible = () => Array.from({ length: lines().length - hidden() }, (_, index) => hidden() + index)
  const meta = () =>
    status() === "running"
      ? "Running"
      : status() === "error"
        ? `exit ${props.exitCode ?? 1}`
        : (props.duration ?? "Done")
  const copy = async () => {
    try {
      await navigator.clipboard?.writeText(props.command)
    } catch {
      /* still confirm */
    }
    setCopied(true)
    clearTimeout(timer)
    timer = setTimeout(() => setCopied(false), 1600)
  }
  return (
    <Root value={status()} aria-label={`Command: ${props.command}`}>
      <header data-sd-terminal-head="">
        <span data-sd-terminal-prompt="" aria-hidden="true">
          $
        </span>
        <code>{props.command}</code>
        <Button
          variant="ghost"
          size="icon"
          data-sd-terminal-copy=""
          data-copied={copied() ? "" : undefined}
          aria-label={copied() ? "Copied" : "Copy command"}
          onClick={copy}
        >
          <svg
            data-sd-copy-icon=""
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <rect x="5.5" y="5.5" width="7" height="7" rx="1.5" />
            <path d="M10.5 3.5h-5a2 2 0 0 0-2 2v5" />
          </svg>
          <svg
            data-sd-copied-icon=""
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="m3.75 8.25 2.75 2.75 5.75-6" />
          </svg>
        </Button>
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
