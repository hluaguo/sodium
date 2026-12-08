import { createSignal, For, Show } from "solid-js"
import type { JSX } from "@solidjs/web"
import { Button } from "./button"
import { StatusGlyph } from "./status-glyph"
import { Textarea } from "./textarea"
import "./prompt-composer.css"

export type ComposerAttachment = { id: string; name: string; size?: string }
export type QueuedMessage = { id: string; text: string }

export type PromptComposerProps = {
  /** Accessible name of the field. Defaults to "Message". */
  label?: string
  placeholder?: string
  defaultValue?: string
  /** The agent is working: an empty send button becomes Stop, and new messages queue. */
  running?: boolean
  /** Enter or the send button. The draft clears afterwards. */
  onSubmit?: (text: string) => void
  onStop?: () => void
  attachments?: ComposerAttachment[]
  onRemoveAttachment?: (id: string) => void
  /** Messages sent while the agent works, waiting their turn. */
  queue?: QueuedMessage[]
  onRemoveQueued?: (id: string) => void
  /** Tools beside the send button: model and effort selectors, attach buttons. */
  children?: JSX.Element
}

const X = () => (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    stroke-width="1.5"
    stroke-linecap="round"
    aria-hidden="true"
  >
    <path d="M5 5l6 6M11 5l-6 6" />
  </svg>
)

/**
 * Where a person talks to an agent. Enter sends, Shift+Enter adds a line, and
 * while the agent works the arrow turns into Stop and new messages queue above.
 */
export function PromptComposer(props: PromptComposerProps) {
  const [draft, setDraft] = createSignal(props.defaultValue ?? "")
  const empty = () => !draft().trim()
  const mode = () => (props.running && empty() ? "stop" : "send")
  const send = () => {
    if (mode() === "stop") return props.onStop?.()
    const text = draft().trim()
    if (!text) return
    props.onSubmit?.(text)
    setDraft("")
  }
  return (
    <div data-slot="prompt-composer" data-running={props.running ? "" : undefined}>
      <Show when={props.queue?.length}>
        <ul data-sd-composer-queue="" aria-label="Queued messages">
          <For each={props.queue}>
            {(item) => (
              <li>
                <StatusGlyph status="pending" />
                <span>{item.text}</span>
                <Show when={props.onRemoveQueued}>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove queued: ${item.text}`}
                    onClick={() => props.onRemoveQueued?.(item.id)}
                  >
                    <X />
                  </Button>
                </Show>
              </li>
            )}
          </For>
        </ul>
      </Show>
      <div data-sd-composer-box="">
        <Show when={props.attachments?.length}>
          <ul data-sd-composer-attachments="" aria-label="Attachments">
            <For each={props.attachments}>
              {(file) => (
                <li>
                  <svg
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M4 2.5h5l3 3v8H4Z" />
                    <path d="M9 2.5v3h3" />
                  </svg>
                  <span>{file.name}</span>
                  <Show when={file.size}>
                    <small>{file.size}</small>
                  </Show>
                  <Show when={props.onRemoveAttachment}>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Remove attachment: ${file.name}`}
                      onClick={() => props.onRemoveAttachment?.(file.id)}
                    >
                      <X />
                    </Button>
                  </Show>
                </li>
              )}
            </For>
          </ul>
        </Show>
        <Textarea
          aria-label={props.label ?? "Message"}
          placeholder={props.placeholder ?? "Ask anything"}
          rows={1}
          submitShortcut="enter"
          value={draft()}
          onValueChange={(value) => setDraft(value)}
          onSubmit={() => send()}
        />
        <div data-sd-composer-footer="">
          <div data-sd-composer-tools="">{props.children}</div>
          <Button
            size="icon"
            data-sd-composer-send=""
            data-mode={mode()}
            aria-label={mode() === "stop" ? "Stop" : "Send message"}
            disabled={mode() === "send" && empty()}
            onClick={() => send()}
          >
            <svg
              data-sd-send-arrow=""
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M8 12.5v-9M4.25 7.25 8 3.5l3.75 3.75" />
            </svg>
            <svg data-sd-send-stop="" viewBox="0 0 16 16" aria-hidden="true">
              <rect x="4.5" y="4.5" width="7" height="7" rx="1.5" fill="currentColor" />
            </svg>
          </Button>
        </div>
      </div>
    </div>
  )
}
