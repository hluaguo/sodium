import { createSignal, createUniqueId, For, Show } from "solid-js"
import { AnimatedNumber } from "./animated-number"
import { Button } from "./button"
import { flipKeyed } from "@/lib/sodium-flip"
import "./collapsible-stack.css"

export type StackItem = { id: string; title: string; detail?: string }
export type CollapsibleStackProps = { items: StackItem[]; label?: string }

export function CollapsibleStack(props: CollapsibleStackProps) {
  const listId = createUniqueId()
  const [expanded, setExpanded] = createSignal(false)
  const [dismissed, setDismissed] = createSignal<string[]>([])
  const items = () => props.items.filter((item) => !dismissed().includes(item.id))
  let list!: HTMLUListElement
  const change = (update: () => void) =>
    flipKeyed(
      list,
      "[data-slot=collapsible-stack-item]",
      "data-id",
      () => {
        update()
        return true
      },
      { observeAttributes: ["aria-hidden", "data-tucked"] },
    )
  return (
    <section
      data-slot="collapsible-stack"
      aria-label={props.label ?? "Notifications"}
      data-expanded={expanded() ? "" : undefined}
    >
      <div data-sd-stack-toolbar="">
        <strong>
          {props.label ?? "Notifications"}{" "}
          <span data-sd-stack-count="">
            <AnimatedNumber label="Remaining notifications" value={items().length} />
          </span>
        </strong>
        <div data-sd-stack-actions="">
          <Button
            variant="ghost"
            size="sm"
            disabled={items().length <= 1}
            aria-controls={listId}
            aria-expanded={expanded() ? "true" : "false"}
            onClick={() => change(() => setExpanded((value) => !value))}
          >
            {expanded() ? "Collapse" : "Expand"}
          </Button>
          <Show when={items().length > 0}>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => change(() => setDismissed(props.items.map((item) => item.id)))}
            >
              Clear all
            </Button>
          </Show>
          <Show when={dismissed().length > 0}>
            <Button variant="ghost" size="sm" onClick={() => change(() => setDismissed([]))}>
              Restore
            </Button>
          </Show>
        </div>
      </div>
      <ul id={listId} ref={list} data-sd-stack-list="" data-depth={String(Math.min(3, items().length))}>
        <For each={items()} keyed={(item) => item.id}>
          {(item, index) => (
            <li
              data-slot="collapsible-stack-item"
              data-id={item().id}
              data-tucked={!expanded() && index() > 2 ? "" : undefined}
              aria-hidden={!expanded() && index() > 0 ? "true" : undefined}
            >
              <div data-sd-stack-card="">
                <div data-sd-stack-content="">
                  <strong>{item().title}</strong>
                  <Show when={item().detail}>
                    <span>{item().detail}</span>
                  </Show>
                </div>
                <Show when={expanded() || index() === 0}>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Dismiss: ${item().title}`}
                    onClick={() => change(() => setDismissed((ids) => [...ids, item().id]))}
                  >
                    <svg
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.5"
                      stroke-linecap="round"
                      aria-hidden="true"
                    >
                      <path d="m4 4 8 8M12 4l-8 8" />
                    </svg>
                  </Button>
                </Show>
              </div>
            </li>
          )}
        </For>
      </ul>
      <Show when={!items().length}>
        <p data-sd-stack-empty="" role="status">
          All caught up
        </p>
      </Show>
    </section>
  )
}
