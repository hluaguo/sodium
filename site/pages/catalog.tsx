import { itemPictures } from "../lib/stills"
import { createEffect, createMemo, createSignal, For, Loading, onSettled, Show } from "solid-js"
import { Dynamic, type JSX } from "@solidjs/web"
import { DogEarBookmark } from "@/components/ui/dog-ear-bookmark"
import { type RegistryItem } from "../lib/catalog.ts"
import { packBento, type BentoShape } from "@/lib/sodium-bento"
import {
  COMPONENT_FAMILIES,
  familyItems,
  familyOf,
  CATALOG_COMPONENTS,
  itemHref,
  matchesCollection,
} from "../lib/discovery"
import { searchTerms } from "../lib/search-terms"
import { prefetchComponent } from "../lib/prefetch"
import { ArrowIcon } from "../lib/icons"
import { useCollectionState } from "../lib/collection-state"
import { useComponentBookmarks } from "../lib/component-bookmarks"
import { fitPreview, preloadPreview } from "../lib/fit-preview"
import { flipVisibleCollection, useSpotlight } from "../lib/motion"
import { playgrounds } from "../playgrounds"
import { LibraryTypes } from "../lib/library-types"
import { ShowcaseHead, CollectionToolbar, EmptyResult, CatalogIndex } from "./showcase-head"
import "./showcase.css"

const FILTERS = ["All", "Saved", ...COMPONENT_FAMILIES]
type Bookmarks = ReturnType<typeof useComponentBookmarks>

const matches = (item: RegistryItem, term: string) =>
  matchesCollection([item.title, item.description, familyOf(item), ...searchTerms(item)].join(" "), term)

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
const previewShape = (item: RegistryItem) =>
  previewShapes[item.name] ?? item.preview ?? (item.showcase ? "wide" : "standard")

function LiveCard(props: {
  item: RegistryItem
  bookmarks: Bookmarks
  shape: BentoShape
  placement?: JSX.CSSProperties
  mounted: () => boolean
  register: (name: string, el: HTMLElement) => void
}) {
  let stage: HTMLDivElement | undefined
  let fit: HTMLDivElement | undefined
  const href = () => itemHref(props.item)
  const saved = () => props.bookmarks.pressed(props.item.name)
  const defaults = () => Object.fromEntries((props.item.controls ?? []).map((c) => [c.name, c.default]))

  onSettled(() => {
    if (!stage || !fit) return
    const bento = props.item.name === "bento-grid"
    const width = (bento ? 52 : props.item.name === "radial-menu" ? 24 : 34) * 16
    return fitPreview(stage, fit, {
      layoutWidth: width,
      maxLayoutWidth: props.item.showcase ? 52 * 16 : width,
      bounded: () => matchMedia("(min-width: 680px)").matches,
      cornerInset: 32,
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
      <DogEarBookmark
        data-agent-hidden
        data-catalog-bookmark
        aria-label={`Save ${props.item.title}`}
        title={saved() ? "Remove bookmark" : "Save component"}
        pressed={saved()}
        onPressedChange={(pressed, details) => props.bookmarks.toggle(props.item.name, pressed, details.event?.target)}
      >
        <div class="cat-card-stage">
          <div class="cat-card-fit fit-preview-frame" ref={stage}>
            <div class="cat-card-stage-inner fit-preview-content" ref={fit}>
              <Show when={props.mounted()}>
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
      </DogEarBookmark>
      <a
        data-agent-hidden
        class="cat-card-meta"
        href={href()}
        onPointerEnter={() => prefetchComponent(props.item.name)}
        onFocus={() => prefetchComponent(props.item.name)}
      >
        <span class="cat-card-title">{props.item.title}</span>
        <span class="cat-card-open" aria-hidden="true">
          <ArrowIcon />
        </span>
      </a>
    </div>
  )
}

const covers = itemPictures(CATALOG_COMPONENTS, ["line-chart", "color-picker", "split-flap", "orbit", "calendar"])

function CatalogGrid(props: {
  items: RegistryItem[]
  bookmarks: Bookmarks
  isMounted: (name: string) => boolean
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
    <div class="catalog-grid" data-wide={props.items.every((item) => item.showcase) ? "" : undefined}>
      <For each={props.items}>
        {(item, index) => (
          <LiveCard
            item={item}
            bookmarks={props.bookmarks}
            shape={shape(item)}
            placement={placements()[index()]}
            mounted={() => props.isMounted(item.name)}
            register={props.register}
          />
        )}
      </For>
    </div>
  )
}

function Catalog() {
  let stage: HTMLDivElement | undefined
  const collection = useCollectionState({
    groups: FILTERS,
    noun: "components",
    onFilterChange: (mutate) => flipVisibleCollection(stage, mutate),
  })
  const { group: filter, setGroup: setFilter, query, setQuery, view } = collection
  const bookmarks = useComponentBookmarks(() => filter() === "Saved")
  const itemsFor = (group: string) => {
    const items = group === "All" || group === "Saved" ? CATALOG_COMPONENTS : familyItems(group)
    return items.filter((item) => (group !== "Saved" || bookmarks.includes(item.name)) && matches(item, query()))
  }
  const visible = createMemo(() => itemsFor(filter()))
  const visibleFamilies = createMemo(() =>
    filter() === "All" ? COMPONENT_FAMILIES.filter((family) => itemsFor(family).length) : [filter()],
  )
  const leading = (group: string) => itemsFor(group).slice(0, 8)
  const warm = (group: string) => {
    for (const item of leading(group)) void preloadPreview(item.name)
  }
  const leadingSet = createMemo(
    () =>
      new Set(
        visible()
          .slice(0, 8)
          .map((item) => item.name),
      ),
  )
  const mountSignals = new Map<string, ReturnType<typeof createSignal<boolean>>>()
  const mountSignal = (name: string) => {
    let pair = mountSignals.get(name)
    if (!pair) {
      pair = createSignal(false)
      mountSignals.set(name, pair)
    }
    return pair
  }
  const isMounted = (name: string) => mountSignal(name)[0]() || leadingSet().has(name)
  const markMounted = (items: Iterable<string>) => {
    for (const name of items) mountSignal(name)[1](true)
  }
  const selectFamily = (family: string) => {
    markMounted(leading(family).map((item) => item.name))
    setFilter(family)
  }
  createEffect(
    () => visible().slice(0, 8),
    (items) => {
      markMounted(items.map((item) => item.name))
      for (const item of items) void preloadPreview(item.name)
    },
  )
  const elsewhere = createMemo(() => (filter() === "All" ? 0 : itemsFor("All").length - visible().length))

  useSpotlight(() => stage)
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
        markMounted(add)
        for (const e of entries) if (e.isIntersecting) mountIO?.unobserve(e.target)
      },
      { rootMargin: "320px 0px" },
    )
    for (const el of cards.values()) mountIO.observe(el)
    return () => mountIO?.disconnect()
  })

  return (
    <article class="showcase catalog">
      <LibraryTypes />
      <ShowcaseHead title="Components" count={visible().length} pictures={covers} />

      <CollectionToolbar
        state={collection}
        groups={FILTERS}
        count={visible().length}
        total={CATALOG_COMPONENTS.length}
        warm={warm}
        select={selectFamily}
        label="Filter by family"
      />

      <div class="catalog-stage" ref={stage}>
        <Show
          when={visible().length}
          fallback={
            <Show
              when={filter() === "Saved" && !query().trim()}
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
              <div class="showcase-empty" role="status" data-agent-hidden>
                <p>Use the bookmark in a preview’s top right corner to save a component here.</p>
                <p class="showcase-empty-actions">
                  <button
                    type="button"
                    onClick={() => {
                      collection.setView("live")
                      setFilter("All")
                    }}
                  >
                    Browse demos
                  </button>
                </p>
              </div>
            </Show>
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
                      bookmarks={bookmarks}
                      isMounted={isMounted}
                      register={register}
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
