import { createEffect, createMemo, createSignal, For, Loading, onSettled, Show } from "solid-js"
import { Dynamic } from "@solidjs/web"
import { freeBlocks, type RegistryItem } from "@registry/registry"
import { blockCatalog, type BlockId } from "../block-catalog"
import { ComponentPage } from "./component"
import { playgrounds } from "../playgrounds"
import { path } from "../router"
import { slideIndicator } from "../lib/motion"
import "./blocks.css"

const groups = [...new Set(freeBlocks.map(block => block.block!.group))]
const GROUPS = ["All free", ...groups.filter(g => g === "Motion & Presentation"), ...groups.filter(g => g !== "Motion & Presentation"), "Premium previews"]
const [group, setGroup] = createSignal("All free")
const [query, setQuery] = createSignal("")
const [view, setView] = createSignal<"live" | "index">("live")
const matches = (content: string, term: string) => term.trim().toLowerCase().split(/\s+/).every(word => content.toLowerCase().includes(word))

function FreeBlockCard(props: { item: RegistryItem }) {
  const [reset, setReset] = createSignal(0)
  return (
    <section class="block-showcase-item">
      <header class="block-showcase-head" data-agent-hidden>
        <div class="block-showcase-meta">
          <h2><a href={`/blocks/${props.item.name}`}>{props.item.title}</a></h2>
          <p>{props.item.description}</p>
        </div>
        <div class="block-showcase-actions">
          <button type="button" class="block-ghost-action" onClick={() => setReset((n) => n + 1)} aria-label={`Reset ${props.item.title}`}>Reset</button>
          <a class="blocks-pricing-link" href={`/blocks/${props.item.name}`}>View source <span aria-hidden="true">↗</span></a>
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

function PremiumPreview(props: { id: BlockId; active?: boolean }) {
  const src = (theme: string) => `/block-previews/${props.id}-${theme}${props.active ? "-active" : ""}.png`
  return (
    <div class="block-image">
      <img class="block-preview-light" src={src("light")} alt="Light theme interface preview" loading="lazy" />
      <img class="block-preview-dark" src={src("dark")} alt="Dark theme interface preview" loading="lazy" />
    </div>
  )
}

function BlockGallery() {
  const filtered = createMemo(() => freeBlocks.filter(block =>
    (group() === "All free" || block.block!.group === group()) &&
    matches([block.title, block.name, block.description, block.block!.group, ...block.block!.features].join(" "), query())
  ))
  const premium = createMemo(() => blockCatalog.filter(block =>
    matches([block.title, block.description, block.group, ...block.features].join(" "), query())
  ))
  let filters: HTMLDivElement | undefined
  let indicator: HTMLSpanElement | undefined
  onSettled(() => {
    const update = slideIndicator(filters!, indicator!, '[aria-pressed="true"]')
    const sync = () => update(true)
    const resize = new ResizeObserver(sync)
    resize.observe(filters!)
    const frame = requestAnimationFrame(sync)
    return () => { cancelAnimationFrame(frame); resize.disconnect() }
  })
  createEffect(() => group(), () => {
    if (filters && indicator) requestAnimationFrame(() => {
      if (filters && indicator && filters.isConnected) slideIndicator(filters, indicator, '[aria-pressed="true"]')()
    })
  })
  return (
    <article class="blocks-page">
      <header class="blocks-heading" data-agent-hidden>
        <div class="blocks-heading-copy">
          <h1>Blocks &amp; Motion</h1>
          <p class="blocks-lede">Application interfaces and visual effects, free to install and adapt in React or Solid.</p>
        </div>
        <a class="block-ghost-action" href="/docs">Installation <span aria-hidden="true">↗</span></a>
      </header>
      <div class="blocks-controls" data-agent-hidden>
        <div class="blocks-filters blocks-category-filters" ref={filters} role="group" aria-label="Filter blocks by category">
          <span class="nav-indicator blocks-filter-indicator" ref={indicator} aria-hidden="true" />
          <For each={GROUPS}>
            {(item) => (
              <button type="button" class="blocks-filter" aria-pressed={group() === item ? "true" : "false"} onClick={() => setGroup(item)}>
                {item}
                <span class="blocks-filter-count">{item === "Premium previews" ? blockCatalog.length : item === "All free" ? freeBlocks.length : freeBlocks.filter(b => b.block!.group === item).length}</span>
              </button>
            )}
          </For>
        </div>
        <div class="blocks-toolbar">
          <label class="blocks-search">
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">
              <circle cx="8.5" cy="8.5" r="4.5" /><path d="m12 12 4 4"/>
            </svg>
            <input type="search" aria-label="Search blocks" placeholder="Search blocks" value={query()} onInput={event => setQuery(event.currentTarget.value)} />
          </label>
          <Show when={group() !== "Premium previews"}>
            <div class="blocks-view" role="group" aria-label="Catalog view">
              <button type="button" aria-pressed={view() === "live" ? "true" : "false"} onClick={() => setView("live")}>Live</button>
              <button type="button" aria-pressed={view() === "index" ? "true" : "false"} onClick={() => setView("index")}>Index</button>
            </div>
          </Show>
          <Show when={query()}>
            <span class="blocks-search-count" role="status">{group() === "Premium previews" ? premium().length : filtered().length} matches</span>
          </Show>
        </div>
      </div>
      <Show when={group() !== "Premium previews"}>
        <Show when={filtered().length} fallback={<p class="blocks-empty" data-agent-hidden>No matching blocks. <button type="button" onClick={() => setQuery("")}>Clear search</button></p>}>
          <Show when={view() === "live"} fallback={
            <div class="block-index" data-agent-hidden>
              <For each={filtered()}>{(block) => (
                <a class="block-index-card" href={`/blocks/${block.name}`}>
                  <span class="block-gallery-group">{block.block!.group}</span>
                  <div><strong>{block.title}</strong><span aria-hidden="true">↗</span></div>
                  <span class="muted">{block.description}</span>
                </a>
              )}</For>
            </div>
          }>
            <div class="blocks-showcase-list">
              <For each={filtered()}>{(block) => <FreeBlockCard item={block} />}</For>
            </div>
          </Show>
        </Show>
      </Show>
      <Show when={group() === "Premium previews"}>
        <section class="premium-showcase" data-agent-hidden>
          <header class="block-showcase-head">
            <div class="block-showcase-meta">
              <h2>Premium previews</h2>
              <p>Separate interfaces planned for the premium library.</p>
            </div>
            <a class="block-ghost-action" href="/pricing">View pricing <span aria-hidden="true">↗</span></a>
          </header>
          <div class="blocks-gallery">
            <For each={premium()}>
              {(block) => (
                <a class="block-gallery-item" href={`/blocks/${block.id}`}>
                  <PremiumPreview id={block.id} />
                  <div class="block-gallery-label"><strong>{block.title}</strong><span aria-hidden="true">↗</span></div>
                </a>
              )}
            </For>
          </div>
          <Show when={!premium().length}><p class="blocks-empty">No matching previews.</p></Show>
        </section>
      </Show>
    </article>
  )
}

function PremiumBlockDetail(props: { id: BlockId }) {
  const block = () => blockCatalog.find((item) => item.id === props.id)!
  const [active, setActive] = createSignal(false)
  return (
    <article class="blocks-page block-detail" data-agent-hidden>
      <a href="/blocks" class="block-back">← All blocks</a>
      <header class="blocks-heading">
        <div class="blocks-heading-copy">
          <span class="block-gallery-group">{block().group}</span>
          <h1>{block().title}</h1>
          <p class="block-description">{block().description}</p>
        </div>
        <a class="blocks-pricing-link" href="/pricing">Premium access <span aria-hidden="true">↗</span></a>
      </header>
      <div class="blocks-filters" role="group" aria-label="Preview state">
        <button class="blocks-filter" type="button" aria-pressed={!active() ? "true" : "false"} onClick={() => setActive(false)}>Default</button>
        <button class="blocks-filter" type="button" aria-pressed={active() ? "true" : "false"} onClick={() => setActive(true)}>In use</button>
      </div>
      <PremiumPreview id={props.id} active={active()} />
      <section class="block-feature-list">
        <h2>Included</h2>
        <ul><For each={block().features}>{(feature) => <li>{feature}</li>}</For></ul>
      </section>
      <p class="blocks-availability">React 19 and Solid 2 source. Premium access is not available for purchase yet.</p>
    </article>
  )
}

function Blocks() {
  const slug = () => path().match(/^\/blocks\/([\w-]+)\/?$/)?.[1]
  const free = () => freeBlocks.find((block) => block.name === slug())
  const premium = () => blockCatalog.find((block) => block.id === slug())
  return (
    <Show when={free()} fallback={
      <Show when={premium()} fallback={<BlockGallery />}>{(block) => <PremiumBlockDetail id={block().id} />}</Show>
    }>
      {(block) => <div class="free-block-doc"><ComponentPage name={block().name} /></div>}
    </Show>
  )
}

export { Blocks }
