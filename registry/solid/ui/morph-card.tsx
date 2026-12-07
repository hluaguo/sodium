import type { JSX } from "@solidjs/web"
import { createSignal, For, Show } from "solid-js"
import { Button } from "./button"
import { flipKeyed } from "@/lib/sodium-flip"
import "./morph-card.css"

export type MorphCardItem = {
  id: string
  title: string
  description: string
  artwork: () => JSX.Element
}

export type MorphCardProps = { label?: string; items: readonly MorphCardItem[] }
export function MorphCard(props: MorphCardProps) {
  const [selected, setSelected] = createSignal<string | undefined>(undefined)
  let container: HTMLDivElement | undefined
  const change = (id: string | undefined) => {
    const previous = selected()
    if (previous === id) return
    flipKeyed(container, "[data-morph-plane]", "data-morph-plane", () => {
      setSelected(id)
      return true
    }, { scale: true })
    requestAnimationFrame(() => {
      const target = id ? container?.querySelector<HTMLElement>("[data-morph-close]") :
        Array.from(container?.querySelectorAll<HTMLElement>("[data-morph-open]") ?? []).find(el => el.getAttribute("data-morph-open") === previous)
      target?.focus({ preventScroll: true })
    })
  }
  return (
    <section data-slot="morph-card" aria-label={props.label ?? "Editorial studies"} onKeyDown={e => { if (e.key === "Escape" && selected()) { e.preventDefault(); change(undefined) } }}>
      <header data-morph-header=""><strong>{props.label ?? "Editorial studies"}</strong><span data-morph-counter="">{selected() ? "Detail" : String(props.items.length).padStart(2, "0") + " studies"}</span></header>
      <div data-morph-grid="" data-expanded={selected() ? "" : undefined} ref={container}>
        <For each={props.items}>{item => (
          <article data-morph-item="" hidden={selected() !== undefined && selected() !== item.id}>
            <div data-morph-plane={item.id}>
              <div data-morph-art="" aria-hidden="true">{item.artwork()}</div>
              <strong>{item.title}</strong>
              <p hidden={selected() !== item.id}>{item.description}</p>
            </div>
            <Show when={selected() === item.id} fallback={<Button data-morph-open={item.id} variant="ghost" size="sm" onClick={() => change(item.id)}>Open {item.title}</Button>}><Button data-morph-close="" variant="outline" size="sm" onClick={() => change(undefined)}>Close detail</Button></Show>
          </article>
        )}</For>
      </div>
    </section>
  )
}
