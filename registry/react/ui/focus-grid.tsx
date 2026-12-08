"use client"
import { useEffect, useRef, useState } from "react"
import { focusFrameSize, measureFocusFrame, type FocusGridItem } from "@/lib/sodium-focus-grid"
import { Toggle } from "./toggle"
import "./focus-grid.css"

export type { FocusGridItem } from "@/lib/sodium-focus-grid"
export type FocusGridProps = {
  items: readonly FocusGridItem[]
  title?: string
  value?: string | null
  defaultValue?: string
  onValueChange?: (id: string | null) => void
}

export function FocusGrid(props: FocusGridProps) {
  const [internal, setInternal] = useState<string | null | undefined>()
  const [hovered, setHovered] = useState<string>()
  const [focused, setFocused] = useState<string>()
  const [frame, setFrame] = useState<ReturnType<typeof measureFocusFrame>>()
  const grid = useRef<HTMLDivElement>(null)
  const value = props.value !== undefined ? props.value : internal === undefined ? props.defaultValue : internal
  const selected = props.items.find((item) => item.id === value)
  const active = selected ?? props.items.find((item) => item.id === (hovered ?? focused)) ?? props.items[0]
  const detail = selected ?? props.items[0]

  useEffect(() => {
    const container = grid.current
    const target = container?.querySelector<HTMLElement>("[data-sd-focus-active]")
    if (!container || !target) return
    const measure = () => setFrame(measureFocusFrame(container, target))
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(container)
    observer.observe(target)
    return () => observer.disconnect()
  }, [active, props.items])

  function select(id: string | null) {
    if (props.value === undefined) setInternal(id)
    props.onValueChange?.(id)
  }

  return (
    <section data-slot="focus-grid" data-sodium-block="" aria-label={props.title ?? "Specimens"}>
      <header data-sd-focus-heading="">
        <strong>{props.title ?? "Specimens"}</strong>
      </header>
      <div data-sd-focus-grid="" ref={grid}>
        {props.items.map((item) => (
          <Toggle
            key={item.id}
            data-sd-focus-tile=""
            data-sd-focus-active={item === active ? "" : undefined}
            aria-label={item.label}
            pressed={item === selected}
            onPointerEnter={(event) => {
              if (event.pointerType !== "touch") setHovered(item.id)
            }}
            onPointerLeave={() => setHovered(undefined)}
            onFocus={() => {
              setHovered(undefined)
              setFocused(item.id)
            }}
            onBlur={() => setFocused(undefined)}
            onPressedChange={(pressed) => select(pressed ? item.id : null)}
          >
            <span data-sd-focus-code="">{item.code}</span>
            <span data-sd-focus-label="">{item.label}</span>
            <span data-sd-focus-reading="">
              {item.metric}
              <span>{item.unit}</span>
            </span>
          </Toggle>
        ))}
        {frame && active && (
          <svg
            data-sd-focus-frame=""
            aria-hidden="true"
            width={focusFrameSize}
            height={focusFrameSize}
            viewBox="0 0 128 128"
            fill="none"
            style={{ transform: `translate3d(${frame.x}px, ${frame.y}px, 0) scale(${frame.sx}, ${frame.sy})` }}
          >
            <path
              d="M1 19V9Q1 1 9 1H19 M109 1H119Q127 1 127 9V19 M127 109V119Q127 127 119 127H109 M19 127H9Q1 127 1 119V109"
              stroke="currentColor"
              strokeWidth="1.5"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        )}
      </div>
      <div data-sd-focus-detail="" aria-live="polite" aria-atomic="true">
        {detail ? (
          <>
            <strong>{detail.label}</strong>
            <span>{detail.summary}</span>
          </>
        ) : (
          <span>No specimens.</span>
        )}
      </div>
    </section>
  )
}
