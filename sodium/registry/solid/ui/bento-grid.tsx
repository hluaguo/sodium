import { createEffect, For } from "solid-js"
import type { JSX } from "@solidjs/web"
import type { BentoItemSpec } from "@/lib/sodium-bento"
import { observeBentoLayout } from "@/lib/sodium-bento-layout"
import "./bento-grid.css"

export type { BentoShape, BentoTilePlacement } from "@/lib/sodium-bento"
export type BentoGridItem = BentoItemSpec & { id: string; label?: string; content: JSX.Element }
export type BentoGridProps = {
  items: readonly BentoGridItem[]
  columns?: 1 | 2 | 3
  gap?: "sm" | "md" | "lg"
  rowHeight?: number
  autoMeasure?: boolean
  label?: string
  class?: string
}

export function BentoGrid(props: BentoGridProps) {
  let root!: HTMLElement
  createEffect(
    () => ({
      items: props.items.map((item) => ({ id: item.id, shape: item.shape, compactTall: item.compactTall })),
      columns: props.columns ?? 3,
      autoMeasure: props.autoMeasure ?? true,
    }),
    (settings) => observeBentoLayout(root, settings.items, settings.columns, settings.autoMeasure),
  )
  return (
    <section
      ref={root}
      data-slot="bento-grid"
      data-tracks="1"
      data-gap={props.gap ?? "md"}
      aria-label={props.label}
      class={props.class}
      style={{ "--sd-bento-row-height": props.rowHeight === undefined ? undefined : `${props.rowHeight}px` }}
    >
      <For each={props.items} keyed={(item) => item.id}>
        {(item) => (
          <article
            data-slot="bento-tile"
            data-bento-id={item().id}
            data-shape={item().shape ?? "standard"}
            data-col-span="1"
            data-row-span="1"
            aria-label={item().label}
          >
            <div data-slot="bento-tile-body">{item().content}</div>
          </article>
        )}
      </For>
    </section>
  )
}
