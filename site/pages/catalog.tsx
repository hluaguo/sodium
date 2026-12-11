import { createEffect, createMemo, createSignal, For, Loading, onSettled, Show } from "solid-js"
import { Dynamic, type JSX } from "@solidjs/web"
import { type RegistryItem } from "@registry/registry"
import { packBento, type BentoShape } from "@/lib/sodium-bento"
import {
  COMPONENT_FAMILIES,
  familyItems,
  familyOf,
  CATALOG_COMPONENTS,
  itemHref,
  matchesCollection,
} from "../lib/discovery"
import { prefetchComponent } from "../lib/docs-cache"
import { ArrowIcon, ClearIcon, FilterIcon } from "../lib/icons"
import { useCollectionState } from "../lib/collection-state"
import { fitPreview, preloadPreview } from "../lib/fit-preview"
import { openSearch } from "../lib/search"
import { flipVisibleCollection, useGlide, useSegmentedIndicator, useSpotlight } from "../lib/motion"
import { playgrounds } from "../playgrounds"
import "./showcase.css"

const FILTERS = ["All", ...COMPONENT_FAMILIES]

const matches = (item: RegistryItem, term: string) =>
  matchesCollection([item.title, item.name, item.description, item.category, familyOf(item)].join(" "), term)

const previewShapes: Record<string, BentoShape> = {
  "radial-menu": "standard",
  "file-input": "wide",
  "code-block": "wide",
  "json-viewer": "tall",
  "date-picker": "tall",
  tree: "tall",
  "navigation-rail": "tall",
  "reorder-list": "tall",
  "upload-progress-card": "wide",
  "expandable-notification": "wide",
  "collapsible-stack": "wide",
}
const previewShape = (item: RegistryItem) => previewShapes[item.name] ?? item.preview ?? "standard"

function LiveCard(props: {
  item: RegistryItem
  shape: BentoShape
  placement?: JSX.CSSProperties
  mounted: boolean
  register: (name: string, el: HTMLElement) => void
}) {
  let stage: HTMLDivElement | undefined
  let fit: HTMLDivElement | undefined
  const href = () => `/components/${props.item.name}`
  const defaults = () => Object.fromEntries((props.item.controls ?? []).map((c) => [c.name, c.default]))

  onSettled(() => {
    if (!stage || !fit) return
    const bento = props.item.name === "bento-grid"
    const width = (bento ? 52 : props.item.name === "radial-menu" ? 24 : 34) * 16
    return fitPreview(stage, fit, {
      layoutWidth: width,
      maxLayoutWidth: width,
      bounded: () => matchMedia("(min-width: 680px)").matches,
      reserveHeight: bento,
      measurementKey: props.item.name,
      initialHeight: props.shape === "tall" || props.shape === "broad-tall" ? 320 : 128,
    })
  })

  return (
    <div
      class="cat-card"
      data-spotlight
      data-card={props.item.name}
      data-collection-key={props.item.name}
      data-preview-size={props.shape}
      style={props.placement}
      ref={(el) => props.register(props.item.name, el)}
    >
      <div class="cat-card-stage">
        <div class="cat-card-fit fit-preview-frame" ref={stage}>
          <div class="cat-card-stage-inner fit-preview-content" ref={fit}>
            <Show when={props.mounted}>
              <Loading
                fallback={
                  <span class="preview-loading" data-preview-loading data-agent-hidden>
                    Loading preview…
                  </span>
                }
              >
                <Dynamic component={playgrounds[props.item.name].Demo} v={defaults()} />
              </Loading>
            </Show>
          </div>
        </div>
      </div>
      <a
        class="cat-card-meta"
        href={href()}
        onPointerEnter={() => prefetchComponent(props.item.name)}
        onFocus={() => prefetchComponent(props.item.name)}
        data-agent-hidden
      >
        <span class="cat-card-title">{props.item.title}</span>
        <span class="cat-card-end">
          <span class="cat-card-open" aria-hidden="true">
            <ArrowIcon />
          </span>
        </span>
      </a>
    </div>
  )
}

function CatalogGrid(props: {
  items: RegistryItem[]
  mounted: ReadonlySet<string>
  register: (name: string, el: HTMLElement) => void
}) {
  const shape = previewShape
  const placements = createMemo(() => {
    const specs = props.items.map((item) => ({ shape: shape(item), compactTall: item.previewCompactTall }))
    const desktop = packBento(specs, 6)
    const tablet = packBento(specs, 2)
    return desktop.map((tile, i) => ({
      "--desktop-column": `${tile.column} / span ${tile.width}`,
      "--desktop-row": `${tile.row} / span ${tile.height}`,
      "--tablet-column": `${tablet[i].column} / span ${tablet[i].width}`,
      "--tablet-row": `${tablet[i].row} / span ${tablet[i].height}`,
    }))
  })
  return (
    <div class="catalog-grid">
      <For each={props.items}>
        {(item, index) => (
          <LiveCard
            item={item}
            shape={shape(item)}
            placement={placements()[index()]}
            mounted={props.mounted.has(item.name)}
            register={props.register}
          />
        )}
      </For>
    </div>
  )
}

function CatalogIndex(props: { items: RegistryItem[]; blocks?: boolean }) {
  let list: HTMLDivElement | undefined
  let pill: HTMLSpanElement | undefined
  useGlide(
    () => list,
    () => pill,
  )
  return (
    <div class="catalog-index-wrap" ref={list} data-agent-hidden>
      <span class="nav-indicator" ref={pill} aria-hidden="true" />
      <ul class="catalog-index">
        <For each={props.items}>
          {(item) => (
            <li
              data-index-component={props.blocks ? undefined : item.name}
              data-block-key={props.blocks ? item.name : undefined}
              data-collection-key={item.name}
            >
              <a
                class={["catalog-index-row", props.blocks && "block-index-card"]}
                href={itemHref(item)}
                onPointerEnter={() => prefetchComponent(item.name)}
                onFocus={() => prefetchComponent(item.name)}
              >
                <strong>{item.title}</strong>
                <span>{item.description}</span>
                <ArrowIcon />
              </a>
            </li>
          )}
        </For>
      </ul>
    </div>
  )
}

function Catalog() {
  let stage: HTMLDivElement | undefined
  const {
    group: filter,
    setGroup: setFilter,
    query,
    setQuery,
    view,
    setView,
    onFilterKeyDown,
    filterRef,
  } = useCollectionState({
    groups: FILTERS,
    noun: "components",
    onFilterChange: (mutate) => flipVisibleCollection(stage, mutate),
  })
  const visibleFamilies = createMemo(() =>
    COMPONENT_FAMILIES.filter(
      (family) =>
        (filter() === "All" || family === filter()) && familyItems(family).some((item) => matches(item, query())),
    ),
  )
  const itemsFor = (family: string) => familyItems(family).filter((item) => matches(item, query()))
  const visible = createMemo(() => visibleFamilies().flatMap(itemsFor))
  const leading = (group: string) =>
    (group === "All" ? CATALOG_COMPONENTS : familyItems(group)).filter((item) => matches(item, query())).slice(0, 8)
  const warm = (group: string) => {
    for (const item of leading(group)) void preloadPreview(item.name)
  }
  const [mounted, setMounted] = createSignal<ReadonlySet<string>>(
    () => new Set(leading(filter()).map((item) => item.name)),
  )
  const selectFamily = (family: string) => {
    setMounted((previous) => new Set([...previous, ...leading(family).map((item) => item.name)]))
    setFilter(family)
  }
  createEffect(
    () => visible().slice(0, 8),
    (items) => {
      setMounted((previous) => new Set([...previous, ...items.map((item) => item.name)]))
      for (const item of items) void preloadPreview(item.name)
    },
  )
  const elsewhere = createMemo(() =>
    filter() === "All" ? 0 : COMPONENT_FAMILIES.flatMap(itemsFor).length - visible().length,
  )

  let filters: HTMLDivElement | undefined
  let indicator: HTMLSpanElement | undefined
  useSpotlight(() => stage)
  let viewGroup: HTMLDivElement | undefined
  let viewIndicator: HTMLSpanElement | undefined
  useSegmentedIndicator(
    () => filters,
    () => indicator,
    () => filter(),
  )

  useSegmentedIndicator(
    () => viewGroup,
    () => viewIndicator,
    () => view(),
  )

  const cards = new Map<string, HTMLElement>()
  let mountIO: IntersectionObserver | undefined
  const names = new WeakMap<Element, string>()
  const register = (name: string, el: HTMLElement) => {
    const previous = cards.get(name)
    if (previous && previous !== el) mountIO?.unobserve(previous)
    cards.set(name, el)
    names.set(el, name)
    mountIO?.observe(el)
  }

  onSettled(() => {
    mountIO = new IntersectionObserver(
      (entries) => {
        const add = entries.filter((e) => e.isIntersecting).map((e) => names.get(e.target)!)
        if (!add.length) return
        setMounted((prev) => new Set([...prev, ...add]))
        for (const e of entries) if (e.isIntersecting) mountIO?.unobserve(e.target)
      },
      { rootMargin: "320px 0px" },
    )
    for (const el of cards.values()) mountIO.observe(el)
    return () => mountIO?.disconnect()
  })

  return (
    <article class="showcase catalog">
      <header class="showcase-head" data-agent-hidden>
        <h1 class="showcase-title">Components</h1>
        <p class="showcase-description">
          {CATALOG_COMPONENTS.length} free, accessible React and SolidJS UI components for Next.js, Vite and Tailwind
          CSS. Install the TypeScript source with the shadcn CLI, complete with dark mode and typed AI agent actions.
        </p>
      </header>

      <div class="showcase-toolbar" data-agent-hidden>
        <div class="showcase-filters" ref={filters} role="group" aria-label="Filter by family">
          <span class="nav-indicator showcase-filter-indicator" ref={indicator} aria-hidden="true" />
          <For each={FILTERS}>
            {(cat) => (
              <button
                type="button"
                class="showcase-filter"
                aria-pressed={filter() === cat ? "true" : "false"}
                onPointerEnter={() => warm(cat)}
                onFocus={() => warm(cat)}
                onPointerDown={() => warm(cat)}
                onClick={() => selectFamily(cat)}
              >
                {cat}
              </button>
            )}
          </For>
        </div>
        <div class="showcase-subbar">
          <div class="showcase-filter-input">
            <FilterIcon />
            <input
              ref={filterRef}
              type="search"
              aria-label="Filter components"
              aria-keyshortcuts="/"
              placeholder="Filter components"
              value={query()}
              onInput={(event) => setQuery(event.currentTarget.value)}
              onKeyDown={onFilterKeyDown}
            />
            <kbd class="showcase-filter-key" aria-hidden="true">
              /
            </kbd>
            <Show when={query()}>
              <button type="button" class="showcase-clear-btn" aria-label="Clear filter" onClick={() => setQuery("")}>
                <ClearIcon />
              </button>
            </Show>
          </div>
          <div ref={viewGroup} class="showcase-view" role="group" aria-label="View">
            <span class="nav-indicator showcase-view-indicator" ref={viewIndicator} aria-hidden="true" />
            <button type="button" aria-pressed={view() === "live" ? "true" : "false"} onClick={() => setView("live")}>
              Demos
            </button>
            <button type="button" aria-pressed={view() === "index" ? "true" : "false"} onClick={() => setView("index")}>
              List
            </button>
          </div>
          <span class="showcase-result-count" role="status" aria-live="polite">
            {visible().length} of {CATALOG_COMPONENTS.length} components
          </span>
        </div>
      </div>

      <div class="catalog-stage" ref={stage}>
        <Show
          when={visible().length}
          fallback={
            <EmptyResult
              query={query()}
              group={filter()}
              noun="components"
              elsewhere={elsewhere()}
              showAll={() => setFilter("All")}
              clear={() => setQuery("")}
            />
          }
        >
          <div class="catalog-families">
            <For each={visibleFamilies()}>
              {(family) => (
                <section class="catalog-family">
                  <Show when={filter() === "All"}>
                    <h2 class="showcase-family-title" data-agent-hidden>
                      {family}
                    </h2>
                  </Show>
                  <Show when={view() === "live"} fallback={<CatalogIndex items={itemsFor(family)} />}>
                    <CatalogGrid items={itemsFor(family)} mounted={mounted()} register={register} />
                  </Show>
                </section>
              )}
            </For>
          </div>
        </Show>
      </div>
    </article>
  )
}

function EmptyResult(props: {
  query: string
  group: string
  noun: string
  elsewhere: number
  showAll: () => void
  clear: () => void
}) {
  return (
    <div class="showcase-empty" role="status" data-agent-hidden>
      <Show
        when={props.elsewhere}
        fallback={
          <>
            <p>Nothing here matches “{props.query.trim()}”.</p>
            <p class="showcase-empty-actions">
              <button type="button" onClick={() => props.clear()}>
                Clear filter
              </button>
              <button type="button" onClick={() => openSearch(props.query.trim())}>
                Search the whole site
              </button>
            </p>
          </>
        }
      >
        <p>
          No {props.group} {props.noun} match “{props.query.trim()}”.
        </p>
        <p class="showcase-empty-actions">
          <button type="button" onClick={() => props.showAll()}>
            Show {props.elsewhere} in all groups
          </button>
          <button type="button" onClick={() => props.clear()}>
            Clear filter
          </button>
        </p>
      </Show>
    </div>
  )
}

export { Catalog, EmptyResult, LiveCard, CatalogIndex }
