import { For } from "solid-js"
import { Button } from "./button"
import { Checkbox } from "./checkbox"
import { flipKeyed } from "@/lib/sodium-flip"
import { moveAt } from "@/lib/sodium-reorder"
import "./reorder-list.css"

export type ReorderItem = { id: string; label: string; checked?: boolean }
export type ReorderListProps = { items: ReorderItem[]; onItemsChange: (items: ReorderItem[]) => void; label?: string }

export function ReorderList(props: ReorderListProps) {
  let list!: HTMLOListElement
  const move = (index: number, direction: -1 | 1) => {
    const next = moveAt(props.items, index, index + direction)
    if (next === props.items) return
    flipKeyed(list, '[data-slot="reorder-list-item"]', "data-id", () => {
      props.onItemsChange(next)
      return true
    })
  }
  return (
    <ol ref={list} data-slot="reorder-list" aria-label={props.label ?? "Reorder list"}>
      <For each={props.items} keyed={(entry) => entry.id}>
        {(item, index) => (
          <li
            data-slot="reorder-list-item"
            data-id={item().id}
            data-checked={item().checked ? "" : undefined}
            onKeyDown={(event) => {
              if (event.altKey && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
                event.preventDefault()
                move(index(), event.key === "ArrowUp" ? -1 : 1)
              }
            }}
          >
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
                onClick={() => move(index(), -1)}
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
                onClick={() => move(index(), 1)}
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
  )
}
