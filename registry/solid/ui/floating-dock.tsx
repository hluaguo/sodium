import type { JSX } from "@solidjs/web"
import { createMemo, createSignal, For } from "solid-js"
import { Toggle } from "./toggle"
import {
  clearDockPointer,
  dockNavigation,
  moveDockPointer,
  type FloatingDockOrientation,
} from "@/lib/sodium-floating-dock"
import "./floating-dock.css"

export type { FloatingDockOrientation } from "@/lib/sodium-floating-dock"
export type FloatingDockItem = { id: string; label: string; icon: JSX.Element }
export type FloatingDockProps = {
  items: FloatingDockItem[]
  label?: string
  orientation?: FloatingDockOrientation
  value?: string
  defaultValue?: string
  onValueChange?: (id: string) => void
}

export function FloatingDock(props: FloatingDockProps) {
  const [internal, setInternal] = createSignal<string>()
  const [focused, setFocused] = createSignal<string>()
  const value = createMemo(() => props.value ?? internal() ?? props.defaultValue ?? props.items[0]?.id)
  const roving = createMemo(() =>
    props.items.some((item) => item.id === focused())
      ? focused()
      : props.items.some((item) => item.id === value())
        ? value()
        : props.items[0]?.id,
  )
  let root!: HTMLDivElement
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
      <For each={props.items}>
        {(item, index) => (
          <Toggle
            data-sd-dock-item=""
            variant="ghost"
            aria-label={item.label}
            pressed={value() === item.id}
            data-active={value() === item.id ? "" : undefined}
            tabindex={roving() === item.id ? 0 : -1}
            onFocus={() => setFocused(item.id)}
            onKeyDown={(event) => dockNavigation(event, root, props.orientation ?? "horizontal", index())}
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
        )}
      </For>
    </div>
  )
}
