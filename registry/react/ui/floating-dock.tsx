"use client"
import { useRef, useState, type ReactNode } from "react"
import { Toggle } from "./toggle"
import {
  clearDockPointer,
  dockNavigation,
  moveDockPointer,
  type FloatingDockOrientation,
} from "@/lib/sodium-floating-dock"
import "./floating-dock.css"

export type { FloatingDockOrientation } from "@/lib/sodium-floating-dock"
export type FloatingDockItem = { id: string; label: string; icon: ReactNode }
export type FloatingDockProps = {
  items: FloatingDockItem[]
  label?: string
  orientation?: FloatingDockOrientation
  value?: string
  defaultValue?: string
  onValueChange?: (id: string) => void
}

export function FloatingDock(props: FloatingDockProps) {
  const [internal, setInternal] = useState<string>()
  const [focused, setFocused] = useState<string>()
  const value = props.value ?? internal ?? props.defaultValue ?? props.items[0]?.id
  const roving = props.items.some((item) => item.id === focused)
    ? focused
    : props.items.some((item) => item.id === value)
      ? value
      : props.items[0]?.id
  const root = useRef<HTMLDivElement>(null)
  return (
    <div
      data-slot="floating-dock"
      role="toolbar"
      aria-label={props.label ?? "Workspace dock"}
      aria-orientation={props.orientation ?? "horizontal"}
      data-orientation={props.orientation ?? "horizontal"}
      ref={root}
      onPointerMove={(event) => {
        if (event.pointerType !== "touch")
          moveDockPointer(event.currentTarget, event.clientX, event.clientY, props.orientation ?? "horizontal")
      }}
      onPointerLeave={(event) => clearDockPointer(event.currentTarget)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(undefined)
      }}
    >
      {props.items.map((item, index) => (
        <Toggle
          key={item.id}
          data-sd-dock-item=""
          variant="ghost"
          aria-label={item.label}
          pressed={value === item.id}
          data-active={value === item.id ? "" : undefined}
          tabIndex={roving === item.id ? 0 : -1}
          onFocus={() => setFocused(item.id)}
          onKeyDown={(event) => {
            if (root.current) dockNavigation(event, root.current, props.orientation ?? "horizontal", index)
          }}
          onPressedChange={(next) => {
            if (!next) return
            if (props.value === undefined) setInternal(item.id)
            props.onValueChange?.(item.id)
          }}
        >
          <span data-sd-dock-glyph="" aria-hidden="true">
            {item.icon}
          </span>
          <span data-sd-dock-label="" aria-hidden="true">
            {item.label}
          </span>
          <span data-sd-dock-dot="" aria-hidden="true" />
        </Toggle>
      ))}
    </div>
  )
}
