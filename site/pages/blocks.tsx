import { itemPictures } from "../lib/stills"
import { createEffect, createMemo, createSignal, For, Loading, onSettled, Show } from "solid-js"
import { Dynamic } from "@solidjs/web"
import { type RegistryItem } from "../lib/catalog.ts"
import { BLOCK_GROUPS, familyOf, itemHref, orderedBlocks, blockItems, matchesCollection } from "../lib/discovery"
import { searchTerms } from "../lib/search-terms"
import { prefetchComponent } from "../lib/prefetch"
import { previewDemos } from "../lib/examples"
import { ArrowIcon, ResetIcon } from "../lib/icons"
import { flipVisibleCollection } from "../lib/motion"
import { useCollectionState } from "../lib/collection-state"
import { fitPreview, preloadPreview, previewReady } from "../lib/fit-preview"
import { LibraryTypes } from "../lib/library-types"
import { ShowcaseHead, CollectionToolbar, EmptyResult, CatalogIndex } from "./showcase-head"
import "./showcase.css"
import "./blocks.css"

const GROUPS = ["All", ...BLOCK_GROUPS]
const leadingBlockHeights: Record<string, number> = {
  "deal-pipeline": 573,
  "customer-directory": 583,
  "dynamic-island": 344,
}
const previewHeight = (item: RegistryItem) => leadingBlockHeights[item.name] ?? 256

function Exhibit(props: {
  item: RegistryItem
  mounted: () => boolean
  register: (name: string, el: HTMLElement) => void
}) {
  const [reset, setReset] = createSignal(0)
  const href = () => itemHref(props.item)
  let frame: HTMLDivElement | undefined
  let fit: HTMLDivElement | undefined
  onSettled(() => {
    if (frame && fit)
      return fitPreview(frame, fit, {
        layoutWidth: 64 * 16,
        measurementKey: props.item.name,
        initialHeight: previewHeight(props.item),
      })
  })

  return (
    <section
      class="exhibit block-showcase-item"
      data-block-key={props.item.name}
      data-collection-key={props.item.name}
      ref={(el) => props.register(props.item.name, el)}
    >
      <header class="exhibit-head" data-agent-hidden>
        <h2 class="exhibit-title" aria-description={props.item.description} data-toc-skip>
          {props.item.title}
        </h2>
        <div class="exhibit-actions">
          <button
            type="button"
            class="exhibit-action exhibit-reset"
            title="Reset"
            disabled={!props.mounted()}
            aria-label={`Reset ${props.item.title}`}
            onClick={() => setReset((n) => n + 1)}
          >
            <ResetIcon />
          </button>
          <a
            class="exhibit-action"
            title="Open page"
            href={href()}
            aria-label={`Open page for ${props.item.title}`}
            onPointerEnter={() => prefetchComponent(props.item.name)}
            onFocus={() => prefetchComponent(props.item.name)}
          >
            <ArrowIcon />
          </a>
        </div>
      </header>
      <div class="exhibit-stage">
        <div
          class="exhibit-demo fit-preview-frame"
          data-sodium-block
          ref={frame}
          style={{ "--fit-reserved-height": `${previewHeight(props.item)}px` }}
        >
          <div class="fit-preview-content" ref={fit}>
            <Show when={props.mounted()}>
              <For each={[reset()]}>
                {() => (
                  <Loading
                    fallback={
                      <span class="preview-loading" data-preview-loading data-agent-hidden>
                        Loading preview…
                      </span>
                    }
                  >
                    <Dynamic component={previewDemos[props.item.name]} />
                  </Loading>
                )}
              </For>
            </Show>
          </div>
        </div>
      </div>
    </section>
  )
}

function BlockIndex(props: { items: RegistryItem[]; grouped: boolean }) {
  return (
    <div class="block-index">
      <For each={BLOCK_GROUPS}>
        {(category) => (
          <Show when={props.items.some((block) => familyOf(block) === category)}>
            <section>
              <Show when={props.grouped}>
                <h2 class="showcase-family-title" data-agent-hidden>
                  {category}
                </h2>
              </Show>
              <CatalogIndex items={props.items.filter((block) => familyOf(block) === category)} blocks />
            </section>
          </Show>
        )}
      </For>
    </div>
  )
}

const covers = itemPictures(orderedBlocks, [
  "image-compare",
  "product-configurator",
  "execution-inspector",
  "place-explorer",
  "activity-heatmap",
])

function Blocks() {
  let stage: HTMLDivElement | undefined
  const collection = useCollectionState({
    groups: GROUPS,
    noun: "blocks",
    onFilterChange: (mutate) => flipVisibleCollection(stage, mutate),
  })
  const { group, setGroup, query, setQuery, view } = collection
  const matching = createMemo(() =>
    orderedBlocks.filter((block) =>
      matchesCollection([block.title, block.description, familyOf(block), ...searchTerms(block)].join(" "), query()),
    ),
  )
  const filtered = createMemo(() => matching().filter((block) => group() === "All" || familyOf(block) === group()))
  const leading = (category: string) =>
    (category === "All" ? orderedBlocks : blockItems(category)).filter((item) => matching().includes(item)).slice(0, 2)
  const warm = (category: string) => Promise.all(leading(category).map((item) => preloadPreview(item.name)))
  const leadingSet = createMemo(
    () =>
      new Set(
        filtered()
          .slice(0, 2)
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
  createEffect(
    () => filtered().slice(0, 2),
    (items) => {
      markMounted(items.map((item) => item.name))
      for (const item of items) void preloadPreview(item.name)
    },
  )
  let selection = 0
  onSettled(() => {
    const cancel = () => {
      selection++
    }
    window.addEventListener("collectionnavigation", cancel)
    window.addEventListener("popstate", cancel)
    return () => {
      cancel()
      window.removeEventListener("collectionnavigation", cancel)
      window.removeEventListener("popstate", cancel)
    }
  })
  const selectGroup = (category: string) => {
    const ticket = ++selection
    const commit = () => {
      if (ticket !== selection) return
      markMounted(leading(category).map((item) => item.name))
      setGroup(category)
    }
    if (view() === "index" || leading(category).every((item) => previewReady(item.name))) commit()
    else void warm(category).then(commit)
  }
  const names = new WeakMap<Element, string>()
  const known = new Set<HTMLElement>()
  let mountIO: IntersectionObserver | undefined
  const register = (name: string, el: HTMLElement) => {
    names.set(el, name)
    if (mountIO) mountIO.observe(el)
    else known.add(el)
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
    for (const el of known) {
      if (!el.isConnected) continue
      mountIO.observe(el)
    }
    known.clear()
    return () => {
      mountIO?.disconnect()
    }
  })

  return (
    <article class="showcase blocks-showcase">
      <LibraryTypes />
      <ShowcaseHead title="Blocks" count={filtered().length} pictures={covers} />

      <CollectionToolbar
        state={collection}
        groups={GROUPS}
        count={filtered().length}
        total={orderedBlocks.length}
        warm={warm}
        select={selectGroup}
        label="Filter blocks by group"
      />

      <div ref={stage}>
        <Show
          when={filtered().length}
          fallback={
            <EmptyResult
              query={query()}
              group={group()}
              noun="blocks"
              elsewhere={group() === "All" ? 0 : matching().length}
              showAll={() => setGroup("All")}
              clear={() => setQuery("")}
            />
          }
        >
          <Show when={view() === "live"} fallback={<BlockIndex items={filtered()} grouped={group() === "All"} />}>
            <div class="exhibit-families">
              <For each={BLOCK_GROUPS}>
                {(category) => (
                  <Show when={filtered().some((block) => familyOf(block) === category)}>
                    <section class="exhibit-family">
                      <Show when={group() === "All"}>
                        <h2 class="showcase-family-title" data-agent-hidden>
                          {category}
                        </h2>
                      </Show>
                      <div class="exhibits">
                        <For each={filtered().filter((block) => familyOf(block) === category)}>
                          {(block) => (
                            <Exhibit item={block} mounted={() => isMounted(block.name)} register={register} />
                          )}
                        </For>
                      </div>
                    </section>
                  </Show>
                )}
              </For>
            </div>
          </Show>
        </Show>
      </div>
    </article>
  )
}

export { Blocks, Exhibit }
