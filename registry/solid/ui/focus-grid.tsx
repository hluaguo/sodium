import { createEffect, createMemo, createSignal, For, onSettled, Show } from "solid-js"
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
  const [internal, setInternal] = createSignal<string | null>()
  const [hovered, setHovered] = createSignal<string>()
  const [focused, setFocused] = createSignal<string>()
  const [frame, setFrame] = createSignal<ReturnType<typeof measureFocusFrame>>()
  const [grid, setGrid] = createSignal<HTMLDivElement>()
  let container!: HTMLDivElement
  onSettled(() => {
    setGrid(container)
  })

  const value = createMemo(() =>
    props.value !== undefined ? props.value : internal() === undefined ? props.defaultValue : internal(),
  )
  const selected = createMemo(() => props.items.find((item) => item.id === value()))
  const active = createMemo(
    () => selected() ?? props.items.find((item) => item.id === (hovered() ?? focused())) ?? props.items[0],
  )
  const detail = createMemo(() => selected() ?? props.items[0])

  createEffect(
    () => [grid(), active(), props.items] as const,
    ([gridElement]) => {
      const target = gridElement?.querySelector<HTMLElement>("[data-sd-focus-active]")
      if (!gridElement || !target) return
      const measure = () => setFrame(measureFocusFrame(gridElement, target))
      measure()
      const observer = new ResizeObserver(measure)
      observer.observe(gridElement)
      observer.observe(target)
      return () => observer.disconnect()
    },
  )

  function select(id: string | null) {
    if (props.value === undefined) setInternal(id)
    props.onValueChange?.(id)
  }

  return (
    <section data-slot="focus-grid" data-sodium-block="" aria-label={props.title ?? "Specimens"}>
      <header data-sd-focus-heading="">
        <strong>{props.title ?? "Specimens"}</strong>
      </header>
      <div data-sd-focus-grid="" ref={container}>
        <For each={props.items}>
          {(item) => (
            <Toggle
              data-sd-focus-tile=""
              data-sd-focus-active={item === active() ? "" : undefined}
              aria-label={item.label}
              pressed={item === selected()}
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
          )}
        </For>
        <Show when={active() && frame()}>
          {(box) => (
            <svg
              data-sd-focus-frame=""
              aria-hidden="true"
              width={focusFrameSize}
              height={focusFrameSize}
              viewBox="0 0 128 128"
              fill="none"
              style={{ transform: `translate3d(${box().x}px, ${box().y}px, 0) scale(${box().sx}, ${box().sy})` }}
            >
              <path
                d="M1 19V9Q1 1 9 1H19 M109 1H119Q127 1 127 9V19 M127 109V119Q127 127 119 127H109 M19 127H9Q1 127 1 119V109"
                stroke="currentColor"
                stroke-width="1.5"
                vector-effect="non-scaling-stroke"
              />
            </svg>
          )}
        </Show>
      </div>
      <div data-sd-focus-detail="" aria-live="polite" aria-atomic="true">
        <Show when={detail()} fallback={<span>No specimens.</span>}>
          {(item) => (
            <>
              <strong>{item().label}</strong>
              <span>{item().summary}</span>
            </>
          )}
        </Show>
      </div>
    </section>
  )
}
