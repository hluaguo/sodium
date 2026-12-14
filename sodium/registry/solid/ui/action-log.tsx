import { For, Show } from "solid-js"
import { Timeline, TimelineItem, TimelineTime, TimelineTitle, TimelineDescription } from "./timeline"
import { Button } from "./button"
import "./action-log.css"

export type LoggedAction = {
  id: string
  title: string
  detail?: string
  time: string
  reversible?: boolean
  undone?: boolean
}

export type ActionLogProps = {
  items: readonly LoggedAction[]
  label?: string
  onUndo?: (id: string) => void
}

export function ActionLog(props: ActionLogProps) {
  return (
    <div data-slot="action-log">
      <Timeline aria-label={props.label ?? "Actions"}>
        <For each={props.items} keyed={(row) => row.id}>
          {(item) => (
            <TimelineItem
              value={item().id}
              data-undone={item().undone ? "" : undefined}
              data-permanent={item().reversible === false ? "" : undefined}
            >
              <TimelineTime>{item().time}</TimelineTime>
              <TimelineTitle data-sd-action-title="">{item().title}</TimelineTitle>
              {item().detail ? <TimelineDescription>{item().detail}</TimelineDescription> : null}
              <span data-sd-action-end="">
                <Show
                  when={!item().undone}
                  fallback={
                    <span data-sd-action-state="" role="status">
                      Undone
                    </span>
                  }
                >
                  <Show
                    when={item().reversible !== false}
                    fallback={
                      <span data-sd-action-lock="" role="img" aria-label="Can't be undone">
                        <svg
                          viewBox="0 0 16 16"
                          fill="none"
                          stroke="currentColor"
                          stroke-width="1.5"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          aria-hidden="true"
                        >
                          <rect x="3.75" y="7.25" width="8.5" height="6" rx="1.5" />
                          <path d="M5.5 7.25V5.5a2.5 2.5 0 0 1 5 0v1.75" />
                        </svg>
                      </span>
                    }
                  >
                    <Show when={props.onUndo}>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Undo: ${item().title}`}
                        onClick={(event) => {
                          event.currentTarget
                            .closest<HTMLElement>('[data-slot="timeline-item"]')
                            ?.focus({ preventScroll: true })
                          props.onUndo?.(item().id)
                        }}
                      >
                        <svg
                          viewBox="0 0 16 16"
                          fill="none"
                          stroke="currentColor"
                          stroke-width="1.5"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M5.5 4.5 3 7l2.5 2.5" />
                          <path d="M3 7h6.5a3 3 0 0 1 0 6H8" />
                        </svg>
                        Undo
                      </Button>
                    </Show>
                  </Show>
                </Show>
              </span>
            </TimelineItem>
          )}
        </For>
      </Timeline>
    </div>
  )
}
