"use client"
import { useState, useRef, type ReactNode } from "react"
import { Button } from "./button"
import { flipKeyed } from "@/lib/sodium-flip"
import "./morph-card.css"

export type MorphCardItem = {
  id: string
  title: string
  description: string
  artwork: () => ReactNode
}

export type MorphCardProps = { label?: string; items: readonly MorphCardItem[] }
export function MorphCard(props: MorphCardProps) {
  const [selected, setSelected] = useState<string | undefined>(undefined)
  const [lastSelected, setLastSelected] = useState<string | undefined>(undefined)
  const container = useRef<HTMLDivElement>(null)
  const change = (id: string | undefined) => {
    const previous = selected
    if (previous === id) return
    flipKeyed(
      container.current,
      "[data-morph-plane]",
      "data-morph-plane",
      () => {
        if (id) setLastSelected(id)
        setSelected(id)
        return true
      },
      { scale: true },
    )
    requestAnimationFrame(() => {
      const target = id
        ? container.current?.querySelector<HTMLElement>("[data-morph-close]")
        : Array.from(container.current?.querySelectorAll<HTMLElement>("[data-morph-open]") ?? []).find(
            (el) => el.getAttribute("data-morph-open") === previous,
          )
      target?.focus({ preventScroll: true })
    })
  }
  return (
    <section
      data-slot="morph-card"
      aria-label={props.label ?? "Editorial studies"}
      onKeyDown={(e) => {
        if (e.key === "Escape" && selected) {
          e.preventDefault()
          change(undefined)
        }
      }}
    >
      <header data-morph-header="">
        <strong>{props.label ?? "Editorial studies"}</strong>
        <span data-morph-counter="">
          {selected ? "Detail" : String(props.items.length).padStart(2, "0") + " studies"}
        </span>
      </header>
      <div data-morph-grid="" data-expanded={selected ? "" : undefined} ref={container}>
        {props.items.map((item, i) => (
          <article
            key={item.id}
            data-morph-item=""
            data-selected={selected === item.id ? "" : undefined}
            data-recent={lastSelected === item.id ? "" : undefined}
            data-receded={selected !== undefined && selected !== item.id ? "" : undefined}
            aria-hidden={selected !== undefined && selected !== item.id ? "true" : undefined}
            inert={selected !== undefined && selected !== item.id}
          >
            <div data-morph-plane={item.id}>
              <div data-morph-art="" aria-hidden="true">
                {item.artwork()}
              </div>
              <div data-morph-caption="">
                <span data-morph-index="">{String(i + 1).padStart(2, "0")}</span>
                <strong>{item.title}</strong>
              </div>
              <p>{item.description}</p>
            </div>
            {selected === item.id ? (
              <Button data-morph-close="" variant="outline" size="sm" onClick={() => change(undefined)}>
                Close detail
              </Button>
            ) : (
              <Button
                data-morph-open={item.id}
                aria-label={"Open " + item.title}
                variant="ghost"
                size="sm"
                onClick={() => change(item.id)}
              >
                <span data-morph-open-label="">Open {item.title}</span>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M4 12 12 4M4 4h8v8" />
                </svg>
              </Button>
            )}
          </article>
        ))}
      </div>
    </section>
  )
}
