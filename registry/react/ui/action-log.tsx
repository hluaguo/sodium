"use client"
import { Button } from "./button"
import "./action-log.css"

export type LoggedAction = {
  id: string
  title: string
  detail?: string
  time: string
  /** Defaults to true. Permanent actions show a lock instead of Undo. */
  reversible?: boolean
  undone?: boolean
}

export type ActionLogProps = {
  items: LoggedAction[]
  /** Accessible name. Defaults to "Actions". */
  label?: string
  onUndo?: (id: string) => void
}

/** Every action an agent took, newest first, each one undoable where it can be. */
export function ActionLog(props: ActionLogProps) {
  return (
    <ol data-slot="action-log" aria-label={props.label ?? "Actions"}>
      {props.items.map((item) => (
        <li
          key={item.id}
          data-undone={item.undone ? "" : undefined}
          data-permanent={item.reversible === false ? "" : undefined}
        >
          <time>{item.time}</time>
          <span data-sd-action-copy="">
            <span data-sd-action-title="">{item.title}</span>
            {item.detail ? <small>{item.detail}</small> : null}
          </span>
          <span data-sd-action-end="">
            {item.undone ? (
              <span data-sd-action-state="">Undone</span>
            ) : item.reversible === false ? (
              <span data-sd-action-lock="" role="img" aria-label="Can't be undone">
                <svg
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="3.75" y="7.25" width="8.5" height="6" rx="1.5" />
                  <path d="M5.5 7.25V5.5a2.5 2.5 0 0 1 5 0v1.75" />
                </svg>
              </span>
            ) : props.onUndo ? (
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Undo: ${item.title}`}
                onClick={() => props.onUndo?.(item.id)}
              >
                <svg
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5.5 4.5 3 7l2.5 2.5" />
                  <path d="M3 7h6.5a3 3 0 0 1 0 6H8" />
                </svg>
                Undo
              </Button>
            ) : null}
          </span>
        </li>
      ))}
    </ol>
  )
}
