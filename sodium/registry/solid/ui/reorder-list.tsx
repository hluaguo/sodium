import { createSignal, For, Show } from "solid-js"
import { Button } from "./button"
import { Checkbox } from "./checkbox"
import { flipKeyed } from "@/lib/sodium-flip"
import { moveAt } from "@/lib/sodium-reorder"
import { reorderSummary, startRowDrag } from "@/lib/sodium-reorder-list"
import "./reorder-list.css"

export type ReorderItem = { id: string; label: string; checked?: boolean }
export type ReorderListProps = { items: ReorderItem[]; onItemsChange: (items: ReorderItem[]) => void; label?: string }

const rowSelector = '[data-slot="reorder-list-item"]'

export function ReorderList(props: ReorderListProps) {
  let list!: HTMLOListElement
  const [status, setStatus] = createSignal("")

  const drop = (from: number, to: number, settle?: () => void) => {
    const next = moveAt(props.items, from, to)
    if (next === props.items && !settle) return
    flipKeyed(list, rowSelector, "data-id", () => {
      settle?.()
      if (next !== props.items) {
        setStatus(`${props.items[from].label}, position ${to + 1} of ${props.items.length}`)
        props.onItemsChange(next)
      }
      return true
    })
  }
  return (
    <section data-slot="reorder-list" aria-label={props.label ?? "Reorder list"}>
      <Show when={props.label}>
        <header data-sd-reorder-head="">
          <h2>{props.label}</h2>
          <span>{reorderSummary(props.items)}</span>
        </header>
      </Show>
      <ol ref={list} data-sd-reorder-rows="">
        <For each={props.items} keyed={(entry) => entry.id}>
          {(item, index) => (
            <li
              data-slot="reorder-list-item"
              data-id={item().id}
              data-checked={item().checked ? "" : undefined}
              onKeyDown={(event) => {
                if (event.altKey && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
                  event.preventDefault()
                  drop(index(), index() + (event.key === "ArrowUp" ? -1 : 1))
                }
              }}
            >
              <span
                data-sd-reorder-grip=""
                aria-hidden="true"
                onPointerDown={(event) => startRowDrag(event, { list: list, selector: rowSelector, onDrop: drop })}
              >
                <svg viewBox="0 0 16 16" fill="currentColor">
                  <path d="M5 4a1 1 0 1 0 2 0 1 1 0 0 0-2 0m4 0a1 1 0 1 0 2 0 1 1 0 0 0-2 0M5 8a1 1 0 1 0 2 0 1 1 0 0 0-2 0m4 0a1 1 0 1 0 2 0 1 1 0 0 0-2 0m-4 4a1 1 0 1 0 2 0 1 1 0 0 0-2 0m4 0a1 1 0 1 0 2 0 1 1 0 0 0-2 0" />
                </svg>
              </span>
              <label>
                <Checkbox
                  checked={!!item().checked}
                  onCheckedChange={(checked) =>
                    props.onItemsChange(
                      props.items.map((entry) =>
                        entry.id === item().id ? { ...entry, checked: checked === true } : entry,
                      ),
                    )
                  }
                />{" "}
                <span>{item().label}</span>
              </label>
              <span data-sd-reorder-controls="">
                <Button
                  variant="ghost"
                  size="icon"
                  focusableWhenDisabled
                  disabled={index() === 0}
                  aria-label={`Move up: ${item().label}`}
                  onClick={() => drop(index(), index() - 1)}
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
                    <path d="m4 10 4-4 4 4" />
                  </svg>
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  focusableWhenDisabled
                  disabled={index() === props.items.length - 1}
                  aria-label={`Move down: ${item().label}`}
                  onClick={() => drop(index(), index() + 1)}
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
                    <path d="m4 6 4 4 4-4" />
                  </svg>
                </Button>
              </span>
            </li>
          )}
        </For>
      </ol>
      <span role="status" data-sd-reorder-status="">
        {status()}
      </span>
    </section>
  )
}
