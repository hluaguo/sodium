"use client"
import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react"
import type { BentoItemSpec } from "@/lib/sodium-bento"
import { observeBentoLayout } from "@/lib/sodium-bento-layout"
import "./bento-grid.css"

export type { BentoShape, BentoTilePlacement } from "@/lib/sodium-bento"
export type BentoGridItem = BentoItemSpec & { id: string; label?: string; content: ReactNode }
export type BentoGridProps = {
  items: readonly BentoGridItem[]
  columns?: 1 | 2 | 3
  gap?: "sm" | "md" | "lg"
  rowHeight?: number
  autoMeasure?: boolean
  label?: string
  className?: string
}

export function BentoGrid(props: BentoGridProps) {
  const root = useRef<HTMLElement>(null)
  useLayoutEffect(
    () => observeBentoLayout(root.current!, props.items, props.columns ?? 3, props.autoMeasure ?? true),
    [props.items, props.columns, props.autoMeasure],
  )
  return (
    <section
      ref={root}
      data-slot="bento-grid"
      data-tracks="1"
      data-gap={props.gap ?? "md"}
      aria-label={props.label}
      className={props.className}
      style={
        { "--sd-bento-row-height": props.rowHeight === undefined ? undefined : `${props.rowHeight}px` } as CSSProperties
      }
    >
      {props.items.map((item) => (
        <article
          key={item.id}
          data-slot="bento-tile"
          data-bento-id={item.id}
          data-shape={item.shape ?? "standard"}
          data-col-span="1"
          data-row-span="1"
          aria-label={item.label}
        >
          <div data-slot="bento-tile-body">{item.content}</div>
        </article>
      ))}
    </section>
  )
}
