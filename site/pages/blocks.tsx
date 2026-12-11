import { createEffect, createMemo, createSignal, For, Loading, onSettled, Show } from "solid-js"
import { Dynamic } from "@solidjs/web"
import { type RegistryItem } from "@registry/registry"
import { BLOCK_GROUPS, itemHref, orderedBlocks, blockItems, matchesCollection } from "../lib/discovery"
import { prefetchComponent } from "../lib/docs-cache"
import { ArrowIcon, ClearIcon, FilterIcon, ResetIcon } from "../lib/icons"
import { flipVisibleCollection, useSegmentedIndicator } from "../lib/motion"
import { useCollectionState } from "../lib/collection-state"
import { fitPreview, preloadPreview, previewDemos, previewReady } from "../lib/fit-preview"
import { CatalogIndex, EmptyResult } from "./catalog"
import "./showcase.css"
import "./blocks.css"

const GROUPS = ["All", ...BLOCK_GROUPS]
const previewHeight = (item: RegistryItem) => (item.name === "dynamic-island" ? 344 : 256)

function Exhibit(props: { item: RegistryItem; mounted: boolean; register: (name: string, el: HTMLElement) => void }) {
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
        <h2 class="exhibit-title" data-toc-skip>
          {props.item.title}
        </h2>
        <p class="exhibit-desc">{props.item.description}</p>
        <div class="exhibit-actions">
          <button
            type="button"
            class="exhibit-action exhibit-reset"
            disabled={!props.mounted}
            aria-label={`Reset ${props.item.title}`}
            onClick={() => setReset((n) => n + 1)}
          >
            <ResetIcon /> Reset
          </button>
          <a
            class="exhibit-action"
            href={href()}
            aria-label={`Open page for ${props.item.title}`}
            onPointerEnter={() => prefetchComponent(props.item.name)}
            onFocus={() => prefetchComponent(props.item.name)}
          >
            Open page <ArrowIcon />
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
            <Show when={props.mounted}>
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
          <Show when={props.items.some((block) => block.block!.group === category)}>
            <section>
              <Show when={props.grouped}>
                <h2 class="showcase-family-title" data-agent-hidden>
                  {category}
                </h2>
              </Show>
              <CatalogIndex items={props.items.filter((block) => block.block!.group === category)} blocks />
            </section>
          </Show>
        )}
      </For>
    </div>
  )
}

function Blocks() {
  let stage: HTMLDivElement | undefined
  const { group, setGroup, query, setQuery, view, setView, onFilterKeyDown, filterRef } = useCollectionState({
    groups: GROUPS,
    noun: "blocks",
    onFilterChange: (mutate) => flipVisibleCollection(stage, mutate),
  })
  const matching = createMemo(() =>
    orderedBlocks.filter((block) =>
      matchesCollection(
        [block.title, block.name, block.description, block.block!.group, ...block.block!.features].join(" "),
        query(),
      ),
    ),
  )
  const filtered = createMemo(() => matching().filter((block) => group() === "All" || block.block!.group === group()))
  const leading = (category: string) =>
    (category === "All" ? orderedBlocks : blockItems(category)).filter((item) => matching().includes(item)).slice(0, 2)
  const warm = (category: string) => Promise.all(leading(category).map((item) => preloadPreview(item.name)))
  const [mounted, setMounted] = createSignal<ReadonlySet<string>>(
    () => new Set(leading(group()).map((item) => item.name)),
  )
  createEffect(
    () => filtered().slice(0, 2),
    (items) => {
      setMounted((previous) => new Set([...previous, ...items.map((item) => item.name)]))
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
      setMounted((previous) => new Set([...previous, ...leading(category).map((item) => item.name)]))
      setGroup(category)
    }
    if (view() === "index" || leading(category).every((item) => previewReady(item.name))) commit()
    else void warm(category).then(commit)
  }
  let filters: HTMLDivElement | undefined
  let indicator: HTMLSpanElement | undefined
  let viewGroup: HTMLDivElement | undefined
  let viewIndicator: HTMLSpanElement | undefined
  useSegmentedIndicator(
    () => filters,
    () => indicator,
    () => group(),
  )
  useSegmentedIndicator(
    () => viewGroup,
    () => viewIndicator,
    () => view(),
  )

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
        setMounted((prev) => new Set([...prev, ...add]))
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
      <header class="showcase-head" data-agent-hidden>
        <h1 class="showcase-title">Blocks</h1>
        <p class="showcase-description">
          {orderedBlocks.length} free, copy-paste UI blocks and motion effects for React and SolidJS, from dashboards
          with charts and data tables to AI agent interfaces, ecommerce, sign-in and account settings.
        </p>
      </header>

      <div class="showcase-toolbar" data-agent-hidden>
        <div
          class="showcase-filters blocks-category-filters"
          ref={filters}
          role="group"
          aria-label="Filter blocks by group"
        >
          <span
            class="nav-indicator showcase-filter-indicator blocks-filter-indicator"
            ref={indicator}
            aria-hidden="true"
          />
          <For each={GROUPS}>
            {(item) => (
              <button
                type="button"
                class="showcase-filter"
                aria-pressed={group() === item ? "true" : "false"}
                onPointerEnter={() => void warm(item)}
                onFocus={() => void warm(item)}
                onPointerDown={() => void warm(item)}
                onClick={() => selectGroup(item)}
              >
                {item}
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
              aria-label="Filter blocks"
              aria-keyshortcuts="/"
              placeholder="Filter blocks"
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
            {filtered().length} of {orderedBlocks.length} blocks
          </span>
        </div>
      </div>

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
                  <Show when={filtered().some((block) => block.block!.group === category)}>
                    <section class="exhibit-family">
                      <Show when={group() === "All"}>
                        <h2 class="showcase-family-title" data-agent-hidden>
                          {category}
                        </h2>
                      </Show>
                      <div class="exhibits">
                        <For each={filtered().filter((block) => block.block!.group === category)}>
                          {(block) => <Exhibit item={block} mounted={mounted().has(block.name)} register={register} />}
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
