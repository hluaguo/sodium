"use client"
import { useRef, useState, type ReactNode } from "react"
import { AttachmentList, type Attachment } from "./attachment-list"
import { Button } from "./button"
import { StatusGlyph } from "./status-glyph"
import { Textarea } from "./textarea"
import "./prompt-composer.css"

export type ComposerAttachment = Attachment
export type QueuedMessage = { id: string; text: string }

export type PromptComposerProps = {
  label?: string
  placeholder?: string
  defaultValue?: string
  running?: boolean
  onSubmit?: (text: string) => void
  onStop?: () => void
  attachments?: readonly ComposerAttachment[]
  onRemoveAttachment?: (id: string) => void
  queue?: QueuedMessage[]
  onRemoveQueued?: (id: string) => void
  children?: ReactNode
}

const X = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
    <path d="M5 5l6 6M11 5l-6 6" />
  </svg>
)

export function PromptComposer(props: PromptComposerProps) {
  const input = useRef<HTMLTextAreaElement>(null)
  const removeAttachment = (id: string) => {
    if (props.attachments?.length === 1) input.current?.focus()
    props.onRemoveAttachment?.(id)
  }
  const [draft, setDraft] = useState(props.defaultValue ?? "")
  const empty = !draft.trim()
  const mode = props.running && empty ? "stop" : "send"
  const send = () => {
    const text = draft.trim()
    if (!text) return
    props.onSubmit?.(text)
    setDraft("")
  }
  return (
    <div data-slot="prompt-composer" data-running={props.running ? "" : undefined}>
      {props.queue?.length ? (
        <ul data-sd-composer-queue="" aria-label="Queued messages">
          {props.queue.map((item) => (
            <li key={item.id}>
              <StatusGlyph status="pending" />
              <span>{item.text}</span>
              {props.onRemoveQueued ? (
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove queued: ${item.text}`}
                  onClick={() => props.onRemoveQueued?.(item.id)}
                >
                  <X />
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      <div data-sd-composer-box="">
        <AttachmentList
          items={props.attachments ?? []}
          onRemove={props.onRemoveAttachment ? removeAttachment : undefined}
        />
        <Textarea
          ref={input}
          aria-label={props.label ?? "Message"}
          placeholder={props.placeholder ?? "Ask anything"}
          rows={1}
          submitShortcut="enter"
          value={draft}
          onValueChange={(value) => setDraft(value)}
          onSubmit={send}
        />
        <div data-sd-composer-footer="">
          <div data-sd-composer-tools="">{props.children}</div>
          <Button
            size="icon"
            data-sd-composer-send=""
            data-mode={mode}
            aria-label={mode === "stop" ? "Stop" : "Send message"}
            disabled={mode === "send" && empty}
            onClick={() => (mode === "stop" ? props.onStop?.() : send())}
          >
            <svg
              data-sd-send-arrow=""
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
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
