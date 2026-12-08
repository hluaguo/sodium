"use client"
import { useRef } from "react"
import { Button } from "./button"
import { Checkbox } from "./checkbox"
import { flip } from "@/lib/sodium-flip"
import { moveItem, type ReorderItem } from "@/lib/sodium-reorder-list"
import "./reorder-list.css"

export type { ReorderItem }
export type ReorderListProps = { items: ReorderItem[]; onItemsChange: (items: ReorderItem[]) => void; label?: string }

export function ReorderList(props: ReorderListProps) {
  const list = useRef<HTMLOListElement>(null)
  const move = (id: string, direction: -1 | 1) => {
    const next = moveItem(props.items, id, direction)
    if (next === props.items || !list.current) return
    flip(
      Array.from(list.current.children, (el) => ({ el: el as HTMLElement, key: (el as HTMLElement).dataset.id! })),
      () => {
        props.onItemsChange(next)
        return true
      },
    )
  }
  return (
    <ol ref={list} data-slot="reorder-list" aria-label={props.label ?? "Reorder list"}>
      {props.items.map((item, index) => (
        <li
          key={item.id}
          data-slot="reorder-list-item"
          data-id={item.id}
          data-checked={item.checked ? "" : undefined}
          onKeyDown={(event) => {
            if (event.altKey && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
              event.preventDefault()
              move(item.id, event.key === "ArrowUp" ? -1 : 1)
            }
          }}
        >
          <label>
            <Checkbox
              checked={!!item.checked}
              onCheckedChange={(checked) =>
                props.onItemsChange(
                  props.items.map((entry) => (entry.id === item.id ? { ...entry, checked: checked === true } : entry)),
                )
              }
            />{" "}
            <span>{item.label}</span>
          </label>
          <span data-sd-reorder-controls="">
            <Button
              variant="ghost"
              size="icon"
              focusableWhenDisabled
              disabled={index === 0}
              aria-label={`Move up: ${item.label}`}
              onClick={() => move(item.id, -1)}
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
                <path d="m4 10 4-4 4 4" />
              </svg>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              focusableWhenDisabled
              disabled={index === props.items.length - 1}
              aria-label={`Move down: ${item.label}`}
              onClick={() => move(item.id, 1)}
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
                <path d="m4 6 4 4 4-4" />
              </svg>
            </Button>
          </span>
        </li>
      ))}
    </ol>
  )
}
