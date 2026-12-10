import { createMemo, createSignal, For, Show } from "solid-js"
import { Toggle } from "./toggle"
import { trackSpotlight, type CursorSpotlightTile } from "@/lib/sodium-cursor-spotlight"
import { hoverCollection } from "@/lib/sodium-hover-collection"
import "./cursor-spotlight.css"

export type { CursorSpotlightTile } from "@/lib/sodium-cursor-spotlight"
export type CursorSpotlightProps = {
  tiles: CursorSpotlightTile[]
  title?: string
  value?: string
  defaultValue?: string
  onValueChange?: (id: string) => void
}

export function CursorSpotlight(props: CursorSpotlightProps) {
  const [hovered, setHovered] = createSignal<string>()
  const [internal, setInternal] = createSignal<string>()
  const value = createMemo(() => props.value ?? internal() ?? props.defaultValue ?? props.tiles[0]?.id)
  const selected = createMemo(() => props.tiles.find((tile) => tile.id === value()))
  return (
    <section data-slot="cursor-spotlight" data-sodium-block="" aria-label={props.title ?? "Overview"}>
      <header data-sd-spot-heading="">
        <strong>{props.title ?? "Overview"}</strong>
        <span>{props.tiles.length} metrics</span>
      </header>
      <div data-sd-spot-grid="" {...hoverCollection((item) => setHovered(item?.dataset.sdHoverItem))}>
        <For each={props.tiles}>
          {(tile) => (
            <Toggle
              data-sd-spot-tile=""
              data-sd-hover-item={tile.id}
              data-sd-spot-hovered={hovered() === tile.id ? "" : undefined}
              aria-label={tile.title}
              pressed={value() === tile.id}
              onPointerMove={(event) => {
                if (event.pointerType !== "touch") trackSpotlight(event.currentTarget, event.clientX, event.clientY)
              }}
              onPressedChange={() => {
                if (props.value === undefined) setInternal(tile.id)
                props.onValueChange?.(tile.id)
              }}
            >
              <span data-sd-spot-sheen="" aria-hidden="true" />
              <span data-sd-spot-tile-content="">
                <span data-sd-spot-title="">{tile.title}</span>
                <span data-sd-spot-value="">{tile.value}</span>
                <span data-sd-spot-caption="">{tile.caption}</span>
              </span>
              <span data-sd-spot-marker="" aria-hidden="true" />
            </Toggle>
          )}
        </For>
      </div>
      <Show when={selected()}>
        {(tile) => (
          <div data-sd-spot-detail="" aria-live="polite">
            <strong>{tile().title}</strong>
            <p>{tile().detail}</p>
          </div>
        )}
      </Show>
    </section>
  )
}
