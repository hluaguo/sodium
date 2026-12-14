"use client"
import { useId, useState, useRef } from "react"
import { AnimatedNumber } from "./animated-number"
import { Button } from "./button"
import { flipKeyed } from "@/lib/sodium-flip"
import "./collapsible-stack.css"

export type StackItem = { id: string; title: string; detail?: string }
export type CollapsibleStackProps = { items: StackItem[]; label?: string }

export function CollapsibleStack(props: CollapsibleStackProps) {
  const listId = useId()
  const [expanded, setExpanded] = useState(false)
  const [dismissed, setDismissed] = useState<string[]>([])
  const items = props.items.filter((item) => !dismissed.includes(item.id))
  const list = useRef<HTMLUListElement>(null)
  const change = (update: () => void) =>
    flipKeyed(
      list.current,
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
      data-expanded={expanded ? "" : undefined}
    >
      <div data-sd-stack-toolbar="">
        <strong>
          {props.label ?? "Notifications"}{" "}
          <span data-sd-stack-count="">
            <AnimatedNumber label="Remaining notifications" value={items.length} />
          </span>
        </strong>
        <div data-sd-stack-actions="">
          <Button
            variant="ghost"
            size="sm"
            disabled={items.length <= 1}
            aria-controls={listId}
            aria-expanded={expanded ? "true" : "false"}
            onClick={() => change(() => setExpanded((value) => !value))}
          >
            {expanded ? "Collapse" : "Expand"}
          </Button>
          {items.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => change(() => setDismissed(props.items.map((item) => item.id)))}
            >
              Clear all
            </Button>
          )}
          {dismissed.length > 0 && (
            <Button variant="ghost" size="sm" onClick={() => change(() => setDismissed([]))}>
              Restore
            </Button>
          )}
        </div>
      </div>
      <ul id={listId} ref={list} data-sd-stack-list="" data-depth={String(Math.min(3, items.length))}>
        {items.map((item, index) => (
          <li
            key={item.id}
            data-slot="collapsible-stack-item"
            data-id={item.id}
            data-tucked={!expanded && index > 2 ? "" : undefined}
            aria-hidden={!expanded && index > 0 ? "true" : undefined}
          >
            <div data-sd-stack-card="">
              <div data-sd-stack-content="">
                <strong>{item.title}</strong>
                {item.detail && <span>{item.detail}</span>}
              </div>
              {(expanded || index === 0) && (
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Dismiss: ${item.title}`}
                  onClick={() => change(() => setDismissed((ids) => [...ids, item.id]))}
                >
                  <svg
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <path d="m4 4 8 8M12 4l-8 8" />
                  </svg>
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>
      {!items.length && (
        <p data-sd-stack-empty="" role="status">
          All caught up
        </p>
      )}
    </section>
  )
}
