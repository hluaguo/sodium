import { createMemo, createSignal, For, Loading, Show } from "solid-js"
import { Dynamic } from "@solidjs/web"
import { freeBlocks, type RegistryItem } from "@registry/registry"
import { flip } from "@registry/shared/lib/sodium-flip"
import { ComponentPage } from "./component"
import { playgrounds } from "../playgrounds"
import { path } from "../router"
import { useSegmentedIndicator, withViewTransition } from "../lib/motion"
import "./blocks.css"

const groups = [...new Set(freeBlocks.map(block => block.block!.group))]
const GROUPS = ["All", ...groups.filter(g => g === "Motion & Presentation"), ...groups.filter(g => g !== "Motion & Presentation")]
const [group, setGroup] = createSignal("All")
const [query, setQuery] = createSignal("")
const [view, setView] = createSignal<"live" | "index">("live")
const matches = (content: string, term: string) => term.trim().toLowerCase().split(/\s+/).every(word => content.toLowerCase().includes(word))

function BlockCard(props: { item: RegistryItem }) {
  const [reset, setReset] = createSignal(0)
  return (
    <section class="block-showcase-item" data-block-key={props.item.name}>
      <header class="block-showcase-head" data-agent-hidden>
        <div class="block-showcase-meta">
          <h2><a href={`/blocks/${props.item.name}`} data-vt-title={`/blocks/${props.item.name}`}>{props.item.title}</a></h2>
          <p>{props.item.description}</p>
        </div>
        <div class="block-showcase-actions">
          <button type="button" class="block-ghost-action" onClick={() => setReset((n) => n + 1)} aria-label={`Reset ${props.item.title}`}>Reset</button>
          <a class="blocks-source-link" href={`/blocks/${props.item.name}`}>View source <span aria-hidden="true">↗</span></a>
        </div>
      </header>
      <div class="block-stage" data-sodium-block>
        <For each={[reset()]}>
          {() => <Loading fallback={<div class="skeleton" />}><Dynamic component={playgrounds[props.item.name].Demo} v={{}} /></Loading>}
        </For>
      </div>
    </section>
  )
}

function BlockGallery() {
  const filtered = createMemo(() => freeBlocks.filter(block =>
    (group() === "All" || block.block!.group === group()) &&
    matches([block.title, block.name, block.description, block.block!.group, ...block.block!.features].join(" "), query())
  ))
  let filters: HTMLDivElement | undefined
  let indicator: HTMLSpanElement | undefined
  let viewGroup: HTMLDivElement | undefined
  let viewIndicator: HTMLSpanElement | undefined
  let indexList: HTMLDivElement | undefined
  let showcaseList: HTMLDivElement | undefined
  useSegmentedIndicator(() => filters, () => indicator, () => group())
  useSegmentedIndicator(() => viewGroup, () => viewIndicator, () => view())

  const activeRows = () => {
    const container = view() === "index" ? indexList : showcaseList
    if (!container) return []
    return Array.from(container.children)
      .filter((node): node is HTMLElement => node instanceof HTMLElement && node.hasAttribute("data-block-key"))
      .map((el) => ({ el, key: el.getAttribute("data-block-key") ?? "" }))
  }

  const updateGroup = (next: string) => {
    if (next === group()) return
    flip(activeRows(), () => {
      setGroup(next)
      return true
    })
  }

  const updateQuery = (next: string) => {
    flip(activeRows(), () => {
      setQuery(next)
      return true
    })
  }

  const updateView = (next: "live" | "index") => {
    if (next === view()) return
    withViewTransition(() => setView(next), "blocks-view")
  }

  return (
    <article class="blocks-page">
      <header class="blocks-heading" data-agent-hidden>
        <div class="blocks-heading-copy">
          <h1>Blocks &amp; Motion</h1>
          <p class="blocks-lede">Application interfaces and visual effects, open source to install and adapt in React or Solid.</p>
        </div>
        <a class="block-ghost-action" href="/docs">Installation <span aria-hidden="true">↗</span></a>
      </header>
      <div class="blocks-controls" data-agent-hidden>
        <div class="blocks-filters blocks-category-filters" ref={filters} role="group" aria-label="Filter blocks by category">
          <span class="nav-indicator blocks-filter-indicator" ref={indicator} aria-hidden="true" />
          <For each={GROUPS}>
            {(item) => (
              <button type="button" class="blocks-filter" aria-pressed={group() === item ? "true" : "false"} onClick={() => updateGroup(item)}>
                {item}
                <span class="blocks-filter-count">{item === "All" ? freeBlocks.length : freeBlocks.filter(b => b.block!.group === item).length}</span>
              </button>
            )}
          </For>
        </div>
        <div class="blocks-toolbar">
          <label class="blocks-search">
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">
              <circle cx="8.5" cy="8.5" r="4.5" /><path d="m12 12 4 4"/>
            </svg>
            <input type="search" aria-label="Search blocks" placeholder="Search blocks" value={query()} onInput={event => updateQuery(event.currentTarget.value)} />
          </label>
          <div ref={viewGroup} class="blocks-view" role="group" aria-label="Catalog view">
            <span class="nav-indicator segmented-indicator" ref={viewIndicator} aria-hidden="true" />
            <button type="button" aria-pressed={view() === "live" ? "true" : "false"} onClick={() => updateView("live")}>Live</button>
            <button type="button" aria-pressed={view() === "index" ? "true" : "false"} onClick={() => updateView("index")}>Index</button>
          </div>
          <Show when={query()}>
            <span class="blocks-search-count" role="status">{filtered().length} matches</span>
          </Show>
        </div>
      </div>
      <Show when={filtered().length} fallback={<p class="blocks-empty" data-agent-hidden>No matching blocks. <button type="button" onClick={() => updateQuery("")}>Clear search</button></p>}>
        <Show when={view() === "live"} fallback={
          <div ref={indexList} class="block-index" data-agent-hidden>
            <For each={filtered()}>{(block) => (
              <a class="block-index-card" data-block-key={block.name} href={`/blocks/${block.name}`}>
                <span class="block-gallery-group">{block.block!.group}</span>
                <div><strong data-vt-title={`/blocks/${block.name}`}>{block.title}</strong><span aria-hidden="true">↗</span></div>
                <span class="muted">{block.description}</span>
              </a>
            )}</For>
          </div>
        }>
          <div ref={showcaseList} class="blocks-showcase-list">
            <For each={filtered()}>{(block) => <BlockCard item={block} />}</For>
          </div>
        </Show>
      </Show>
    </article>
  )
}

function Blocks() {
  const slug = () => path().match(/^\/blocks\/([\w-]+)\/?$/)?.[1]
  const active = () => freeBlocks.find((block) => block.name === slug())
  return (
    <Show when={active()} fallback={<BlockGallery />}>
      {(block) => <div class="free-block-doc"><ComponentPage name={block().name} /></div>}
    </Show>
  )
}

export { Blocks }
