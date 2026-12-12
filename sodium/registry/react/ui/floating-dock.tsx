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
export type FloatingDockLink = FloatingDockItem & { href: string; shortLabel?: string }
type ToolbarDockProps = {
  mode?: "toolbar"
  items: FloatingDockItem[]
  label?: string
  orientation?: FloatingDockOrientation
  value?: string
  defaultValue?: string
  onValueChange?: (id: string) => void
}

type NavigationDockProps = {
  mode: "navigation"
  items: FloatingDockLink[]
  label?: string
  value?: string
  className?: string
  children?: ReactNode
}
export type FloatingDockProps = ToolbarDockProps | NavigationDockProps

export function FloatingDockContent(props: { icon: ReactNode; label: string; shortLabel?: string }) {
  return (
    <>
      <span data-sd-dock-glyph="" aria-hidden="true">
        {props.icon}
      </span>
      <span data-sd-dock-label="" aria-hidden="true">
        {props.label}
      </span>
      {props.shortLabel && (
        <span data-sd-dock-short-label="" aria-hidden="true">
          {props.shortLabel}
        </span>
      )}
      <span data-sd-dock-dot="" aria-hidden="true" />
    </>
  )
}

function NavigationDock(props: NavigationDockProps) {
  return (
    <nav
      data-slot="floating-dock"
      data-mode="navigation"
      className={props.className}
      aria-label={props.label ?? "Navigation"}
    >
      {props.items.map((item) => (
        <a
          key={item.id}
          data-sd-dock-item=""
          href={item.href}
          aria-label={item.label}
          aria-current={props.value === item.id ? "page" : undefined}
          data-active={props.value === item.id ? "" : undefined}
        >
          <FloatingDockContent icon={item.icon} label={item.label} shortLabel={item.shortLabel ?? item.label} />
        </a>
      ))}
      {props.children}
    </nav>
  )
}

function ToolbarDock(props: ToolbarDockProps) {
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
      data-mode="toolbar"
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
          <FloatingDockContent icon={item.icon} label={item.label} />
        </Toggle>
      ))}
    </div>
  )
}

export function FloatingDock(props: FloatingDockProps) {
  return props.mode === "navigation" ? <NavigationDock {...props} /> : <ToolbarDock {...props} />
}
