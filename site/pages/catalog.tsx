import { createMemo, createSignal, For, Loading, onSettled, Show } from "solid-js"
import { Dynamic, type JSX } from "@solidjs/web"
import { type RegistryItem } from "@registry/registry"
import { packBento, promoteBentoShape, type BentoShape } from "@/lib/sodium-bento"
import { naturalBentoShape } from "@/lib/sodium-bento-layout"
import { COMPONENT_FAMILIES, familyItems, CATALOG_COMPONENTS } from "../lib/discovery"
import { prefetchComponent } from "../lib/docs-cache"
import { ArrowIcon, ClearIcon, FilterIcon } from "../lib/icons"
import { useCollectionState } from "../lib/collection-state"
import { fitPreview } from "../lib/fit-preview"
import { openSearch } from "../lib/search"
import { useGlide, useSegmentedIndicator, useSpotlight } from "../lib/motion"
import { playgrounds } from "../playgrounds"
import "./showcase.css"

const FILTERS = ["All", ...COMPONENT_FAMILIES]

const matches = (item: RegistryItem, term: string) => {
  const hay = [item.title, item.name, item.description, item.category].join(" ").toLowerCase()
  return term
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .every((word) => hay.includes(word))
}

/** One live card. The demo mounts once the card nears the screen. */
function LiveCard(props: {
  item: RegistryItem
  shape: BentoShape
  onMeasure: (name: string, shape: BentoShape) => void
  placement?: JSX.CSSProperties
  mounted: boolean
  register: (name: string, el: HTMLElement) => void
}) {
  let stage: HTMLDivElement | undefined
  let fit: HTMLDivElement | undefined
  const href = () => `/components/${props.item.name}`
  const defaults = () => Object.fromEntries((props.item.controls ?? []).map((c) => [c.name, c.default]))

  // Scale demos that are bigger than their tile, so every card reads as a whole.
  onSettled(() => {
    if (!stage || !fit) return
    const bento = props.item.name === "bento-grid"
    return fitPreview(stage, fit, {
      layoutWidth: (bento ? 52 : 34) * 16,
      maxLayoutWidth: (bento ? 52 : 34) * 16,
      bounded: () => matchMedia("(min-width: 680px)").matches,
      reserveHeight: bento,
      onMeasure: (content) => {
        if (props.mounted && !props.item.preview && content.offsetHeight)
          props.onMeasure(props.item.name, naturalBentoShape(content))
      },
    })
  })

  return (
    <div
      class="cat-card"
      data-spotlight
      data-card={props.item.name}
      data-preview-size={props.shape}
      style={props.placement}
      ref={(el) => props.register(props.item.name, el)}
    >
      <div class="cat-card-stage">
        <div class="cat-card-fit fit-preview-frame" ref={stage}>
          <div class="cat-card-stage-inner fit-preview-content" ref={fit}>
            <Show when={props.mounted}>
              <Loading fallback={null}>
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
  measuredShapes: ReadonlyMap<string, BentoShape>
  onMeasure: (name: string, shape: BentoShape) => void
  register: (name: string, el: HTMLElement) => void
}) {
  const shape = (item: RegistryItem) => item.preview ?? props.measuredShapes.get(item.name) ?? "standard"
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
            onMeasure={props.onMeasure}
            mounted={props.mounted.has(item.name)}
            register={props.register}
          />
        )}
      </For>
    </div>
  )
}

function CatalogIndex(props: { items: RegistryItem[] }) {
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
            <li data-index-component={item.name}>
              <a
                class="catalog-index-row"
                href={`/components/${item.name}`}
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
  const {
    group: filter,
    setGroup: setFilter,
    query,
    setQuery,
    view,
    setView,
    onFilterKeyDown,
    filterRef,
  } = useCollectionState({ groups: FILTERS, noun: "components" })
  const [mounted, setMounted] = createSignal<ReadonlySet<string>>(
    new Set(familyItems(COMPONENT_FAMILIES[0]).map((item) => item.name)),
  )
  const [measuredShapes, setMeasuredShapes] = createSignal<ReadonlyMap<string, BentoShape>>(new Map())
  const onMeasure = (name: string, shape: BentoShape) =>
    setMeasuredShapes((previous) => {
      const current = previous.get(name) ?? "standard"
      const next = promoteBentoShape(current, shape)
      return current === next ? previous : new Map(previous).set(name, next)
    })
  const visibleFamilies = createMemo(() =>
    COMPONENT_FAMILIES.filter(
      (family) =>
        (filter() === "All" || family === filter()) && familyItems(family).some((item) => matches(item, query())),
    ),
  )
  const itemsFor = (family: string) => familyItems(family).filter((item) => matches(item, query()))
  const visible = createMemo(() => visibleFamilies().flatMap(itemsFor))
  // Matches the family filter is hiding, so an empty result can point to them.
  const elsewhere = createMemo(() =>
    filter() === "All" ? 0 : COMPONENT_FAMILIES.flatMap(itemsFor).length - visible().length,
  )

  let filters: HTMLDivElement | undefined
  let indicator: HTMLSpanElement | undefined
  let stage: HTMLDivElement | undefined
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
                onClick={() => setFilter(cat)}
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
              Live
            </button>
            <button type="button" aria-pressed={view() === "index" ? "true" : "false"} onClick={() => setView("index")}>
              Index
            </button>
          </div>
          <span class="sr-only" role="status" aria-live="polite">
            {visible().length} {visible().length === 1 ? "component" : "components"}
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
                    <CatalogGrid
                      items={itemsFor(family)}
                      mounted={mounted()}
                      register={register}
                      measuredShapes={measuredShapes()}
                      onMeasure={onMeasure}
                    />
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

/**
 * Says why the list is empty and offers the one step most likely wanted:
 * widen the group when matches sit outside it, otherwise clear or search the site.
 */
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

export { Catalog, EmptyResult, LiveCard }
