"use client"
import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react"
import { radialNextIndex, radialOffset, type RadialMenuItem as Action } from "@/lib/sodium-radial-menu"
import { Button } from "./button"
import "./radial-menu.css"

export type RadialMenuItem = Action & { icon: ReactNode }
export type RadialMenuProps = {
  items: readonly RadialMenuItem[]
  label?: string
  radiusPx?: number
  startAngleDeg?: number
  closeOnSelect?: boolean
  onSelect?: (id: string) => void
}

export function RadialMenu(props: RadialMenuProps) {
  const [expanded, setExpanded] = useState(false)
  const [focused, setFocused] = useState<string>()
  const open = expanded && props.items.length > 0
  const active = props.items.find((item) => item.id === focused)?.id ?? props.items[0]?.id
  const radius = Math.max(0, props.radiusPx ?? 64)
  const toolbarId = useId()
  const toolbar = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)

  useLayoutEffect(() => {
    if (open) toolbar.current?.querySelector<HTMLButtonElement>("button")?.focus()
  }, [open])

  function close() {
    trigger.current?.focus()
    setExpanded(false)
  }

  function navigate(event: KeyboardEvent) {
    if (!open || !toolbar.current) return
    if (event.key === "Escape") {
      event.preventDefault()
      event.stopPropagation()
      close()
      return
    }
    const delta = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
    if (!delta) return
    event.preventDefault()
    const buttons = Array.from(toolbar.current.querySelectorAll("button"))
    const index = buttons.indexOf(event.target as HTMLButtonElement)
    buttons[radialNextIndex(index < 0 && delta < 0 ? 0 : index, delta, buttons.length)]?.focus()
  }

  return (
    <div
      data-slot="radial-menu"
      data-state={open ? "open" : "closed"}
      style={{ "--sd-radial-radius": `${radius}px` } as CSSProperties}
      onKeyDown={navigate}
    >
      <Button
        ref={trigger}
        data-sd-radial-trigger=""
        size="icon"
        aria-label={props.label ?? "Quick actions"}
        aria-expanded={open}
        aria-controls={toolbarId}
        disabled={!props.items.length}
        onClick={() => {
          if (open) close()
          else setExpanded(true)
        }}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        >
          <path d="M8 3v10M3 8h10" />
        </svg>
      </Button>
      <div
        ref={toolbar}
        id={toolbarId}
        role="toolbar"
        aria-label={props.label ?? "Quick actions"}
        aria-hidden={open ? undefined : "true"}
      >
        {props.items.map((item, index) => {
          const offset = radialOffset(index, props.items.length, radius, props.startAngleDeg ?? -90)
          return (
            <Button
              key={item.id}
              data-sd-radial-item=""
              size="icon"
              variant="outline"
              aria-label={item.label}
              inert={!open}
              aria-hidden={open ? undefined : "true"}
              tabIndex={open && active === item.id ? 0 : -1}
              style={
                {
                  "--sd-radial-x": `${offset.x}px`,
                  "--sd-radial-y": `${offset.y}px`,
                  "--sd-radial-i": String(index),
                } as CSSProperties
              }
              onFocus={() => setFocused(item.id)}
              onClick={() => {
                if (!open) return
                if (props.closeOnSelect !== false) close()
                props.onSelect?.(item.id)
              }}
            >
              <span data-sd-radial-icon="" aria-hidden="true">
                {item.icon}
              </span>
              <span data-sd-radial-label="" aria-hidden="true">
                {item.label}
                {item.shortcut && <kbd>{item.shortcut}</kbd>}
              </span>
            </Button>
          )
        })}
      </div>
    </div>
  )
}
