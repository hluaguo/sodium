"use client"
import { Button } from "./button"
import "./attachment-list.css"

export type Attachment = { id: string; name: string; size?: string; url?: string }
export type AttachmentListProps = {
  items: readonly Attachment[]
  label?: string
  onRemove?: (id: string) => void
}

export function AttachmentList(props: AttachmentListProps) {
  const remove = (id: string, button: HTMLElement) => {
    const row = button.closest("li")
    const neighbor = row?.nextElementSibling ?? row?.previousElementSibling
    neighbor?.querySelector("button")?.focus({ preventScroll: true })
    props.onRemove?.(id)
  }
  return props.items.length ? (
    <ul data-slot="attachment-list" aria-label={props.label ?? "Attachments"}>
      {props.items.map((file) => (
        <li data-slot="attachment-list-item" key={file.id}>
          {file.url ? (
            <img src={file.url} alt="" />
          ) : (
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M4 2.5h5l3 3v8H4Z" />
              <path d="M9 2.5v3h3" />
            </svg>
          )}
          <span title={file.name} dir="auto">
            {file.name}
          </span>
          {file.size ? <small>{file.size}</small> : null}
          {props.onRemove ? (
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Remove attachment: ${file.name}`}
              onClick={(event) => remove(file.id, event.currentTarget)}
            >
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M5 5l6 6M11 5l-6 6" />
              </svg>
            </Button>
          ) : null}
        </li>
      ))}
    </ul>
  ) : null
}
