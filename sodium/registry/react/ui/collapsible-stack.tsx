"use client"
import { useId, useRef, useState } from "react"
import { AnimatedNumber } from "./animated-number"
import { Button } from "./button"
import { flipKeyed } from "@/lib/sodium-flip"
import "./collapsible-stack.css"

export type StackTone = "neutral" | "success" | "warning" | "danger"
export type StackItem = {
  id: string
  title: string
  detail?: string
  time?: string
  tone?: StackTone
  action?: string
}
export type CollapsibleStackProps = {
  items: StackItem[]
  label?: string
  onAction?: (id: string) => void
  onDismiss?: (ids: string[]) => void
  onRestore?: (ids: string[]) => void
}

export function CollapsibleStack(props: CollapsibleStackProps) {
  const listId = useId()
  const [expanded, setExpanded] = useState(false)
  const [batches, setBatches] = useState<string[][]>([])
  const items = props.items.filter((item) => !batches.some((batch) => batch.includes(item.id)))
  const root = useRef<HTMLElement>(null)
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
  const focusAt = (index: number) =>
    requestAnimationFrame(() => {
      const buttons = root.current?.querySelectorAll<HTMLElement>("[data-sd-stack-dismiss]")
      const target =
        buttons?.[Math.min(index, buttons.length - 1)] ?? root.current?.querySelector<HTMLElement>("button")
      target?.focus({ preventScroll: true })
    })
  const dismiss = (ids: string[], index = 0) => {
    change(() => setBatches((list) => [...list, ids]))
    props.onDismiss?.(ids)
    focusAt(index)
  }
  const undo = () => {
    const last = batches.at(-1)
    if (!last) return
    change(() => setBatches((list) => list.slice(0, -1)))
    props.onRestore?.(last)
    focusAt(0)
  }
  const toggle = () => change(() => setExpanded((value) => !value))
  return (
    <section
      ref={root}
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
          {batches.length > 0 && (
            <Button variant="ghost" size="sm" onClick={undo}>
              Undo
            </Button>
          )}
          {expanded && items.length > 1 && (
            <Button variant="ghost" size="sm" onClick={() => dismiss(items.map((item) => item.id))}>
              Clear all
            </Button>
          )}
          {items.length > 1 && (
            <Button
              variant="ghost"
              size="sm"
              aria-controls={listId}
              aria-expanded={expanded ? "true" : "false"}
              onClick={toggle}
            >
              {expanded ? "Collapse" : "Expand"}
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
            data-tone={item.tone ?? "neutral"}
            data-tucked={!expanded && index > 2 ? "" : undefined}
            aria-hidden={!expanded && index > 0 ? "true" : undefined}
          >
            <div data-sd-stack-card="">
              <div data-sd-stack-content="">
                <p>
                  <strong>{item.title}</strong>
                  {item.time && <time>{item.time}</time>}
                </p>
                {item.detail && <span>{item.detail}</span>}
              </div>
              {(expanded || index === 0) && (
                <>
                  {item.action && (
                    <Button
                      variant="outline"
                      size="sm"
                      aria-label={`${item.action}: ${item.title}`}
                      onClick={() => {
                        props.onAction?.(item.id)
                        dismiss([item.id], index)
                      }}
                    >
                      {item.action}
                    </Button>
                  )}
                  <Button
                    data-sd-stack-dismiss=""
                    variant="ghost"
                    size="icon"
                    aria-label={`Dismiss: ${item.title}`}
                    onClick={() => dismiss([item.id], index)}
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
                </>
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
