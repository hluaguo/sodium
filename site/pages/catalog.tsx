import { createMemo, createSignal, For, Loading, onSettled, Show } from "solid-js"
import { Dynamic, type JSX } from "@solidjs/web"
import { type RegistryItem } from "@registry/registry"
import { packBento, promoteBentoShape, type BentoShape } from "@/lib/sodium-bento"
import { naturalBentoShape, observeBentoContent } from "@/lib/sodium-bento-layout"
import { COMPONENT_FAMILIES, familyItems } from "../lib/discovery"
import { prefetchComponent } from "../lib/docs-cache"
import { ArrowIcon, ClearIcon, FilterIcon } from "../lib/icons"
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
    const frame = stage
    const content = fit
    const ro = new ResizeObserver(() => {
      // Reserve the unfiltered bento's space so its controls keep their scale
      // and position while filtering changes the number of visible rows.
      if (
        props.item.name === "bento-grid" &&
        !content.style.minHeight &&
        content.querySelector('[data-slot="bento-grid"]') &&
        content.offsetHeight
      ) {
        content.style.minHeight = `${content.offsetHeight}px`
      }
      if (props.mounted && !props.item.preview && content.offsetWidth && content.offsetHeight) {
        props.onMeasure(props.item.name, naturalBentoShape(content))
      }
      const style = getComputedStyle(frame)
      const availW = frame.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
      const availH = frame.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom)
      const widthScale = Math.min(1, availW / Math.max(1, content.offsetWidth))
      frame.style.setProperty("--demo-height", `${content.offsetHeight * widthScale}px`)
      const scale = Math.min(widthScale, availH / Math.max(1, content.offsetHeight))
      content.style.scale = scale < 1 ? String(scale) : ""
    })
    ro.observe(stage)
    ro.observe(content)
    const stopContent = props.item.preview ? undefined : observeBentoContent(content, ro)
    return () => {
      ro.disconnect()
      stopContent?.()
    }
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
      <div class="cat-card-stage" ref={stage}>
        <div class="cat-card-stage-inner" ref={fit}>
          <Show when={props.mounted}>
            <Loading fallback={null}>
              <Dynamic component={playgrounds[props.item.name].Demo} v={defaults()} />
            </Loading>
          </Show>
        </div>
      </div>
      <a
        class="cat-card-meta"
        href={href()}
        onPointerEnter={() => prefetchComponent(props.item.name)}
        onFocus={() => prefetchComponent(props.item.name)}
        data-agent-hidden
      >
        <span class="cat-card-title" data-vt-title={href()}>
          {props.item.title}
        </span>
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
                <strong data-vt-title={`/components/${item.name}`}>{item.title}</strong>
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
  const [filter, setFilter] = createSignal("All")
  const [view, setView] = createSignal<"live" | "index">("live")
  const [query, setQuery] = createSignal("")
  const [mounted, setMounted] = createSignal<ReadonlySet<string>>(new Set())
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
              type="search"
              aria-label="Filter components"
              placeholder="Filter…"
              value={query()}
              onInput={(event) => setQuery(event.currentTarget.value)}
            />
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
            <p class="showcase-empty" data-agent-hidden>
              Nothing matches “{query()}”.{" "}
              <button type="button" onClick={() => setQuery("")}>
                Clear filter
              </button>
            </p>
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

export { Catalog, LiveCard }
