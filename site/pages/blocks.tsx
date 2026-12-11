import { createMemo, createSignal, For, Loading, onSettled, Show } from "solid-js"
import { Dynamic } from "@solidjs/web"
import { type RegistryItem } from "@registry/registry"
import { BLOCK_GROUPS, itemHref, orderedBlocks } from "../lib/discovery"
import { prefetchComponent } from "../lib/docs-cache"
import { playgrounds } from "../playgrounds"
import { ArrowIcon, ClearIcon, FilterIcon, ResetIcon } from "../lib/icons"
import { useSegmentedIndicator, useSpotlight } from "../lib/motion"
import { useCollectionState } from "../lib/collection-state"
import { fitPreview } from "../lib/fit-preview"
import { EmptyResult } from "./catalog"
import "./showcase.css"
import "./blocks.css"

const GROUPS = ["All", ...BLOCK_GROUPS]
const matches = (content: string, term: string) =>
  term
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .every((word) => content.toLowerCase().includes(word))

function Exhibit(props: { item: RegistryItem; mounted: boolean; register: (name: string, el: HTMLElement) => void }) {
  const [reset, setReset] = createSignal(0)
  const href = () => itemHref(props.item)
  let frame: HTMLDivElement | undefined
  let fit: HTMLDivElement | undefined
  onSettled(() => {
    if (frame && fit) return fitPreview(frame, fit, { layoutWidth: 64 * 16 })
  })

  return (
    <section
      class="exhibit block-showcase-item"
      data-block-key={props.item.name}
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
        <div class="exhibit-demo fit-preview-frame" data-sodium-block ref={frame}>
          <div class="fit-preview-content" ref={fit}>
            <Show when={props.mounted}>
              <For each={[reset()]}>
                {() => (
                  <Loading fallback={null}>
                    <Dynamic component={playgrounds[props.item.name].Demo} v={{}} />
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
  let wrap: HTMLDivElement | undefined
  useSpotlight(() => wrap)
  return (
    <div class="block-index" ref={wrap} data-agent-hidden>
      <For each={BLOCK_GROUPS}>
        {(category) => (
          <Show when={props.items.some((block) => block.block!.group === category)}>
            <section class="block-index-family">
              <Show when={props.grouped}>
                <h2 class="showcase-family-title">{category}</h2>
              </Show>
              <ul class="block-index-list">
                <For each={props.items.filter((block) => block.block!.group === category)}>
                  {(block) => (
                    <li data-block-key={block.name}>
                      <a
                        class="block-index-row block-index-card"
                        data-spotlight
                        href={`/blocks/${block.name}`}
                        onPointerEnter={() => prefetchComponent(block.name)}
                        onFocus={() => prefetchComponent(block.name)}
                      >
                        <strong>{block.title}</strong>
                        <span class="block-index-desc">{block.description}</span>
                        <span class="block-features">
                          <For each={block.block!.features.slice(0, 2)}>{(feature) => <span>{feature}</span>}</For>
                        </span>
                        <span class="block-index-go" aria-hidden="true">
                          <ArrowIcon />
                        </span>
                      </a>
                    </li>
                  )}
                </For>
              </ul>
            </section>
          </Show>
        )}
      </For>
    </div>
  )
}

function Blocks() {
  const { group, setGroup, query, setQuery, view, setView, onFilterKeyDown, filterRef } = useCollectionState({
    groups: GROUPS,
    noun: "blocks",
  })
  const matching = createMemo(() =>
    orderedBlocks.filter((block) =>
      matches(
        [block.title, block.name, block.description, block.block!.group, ...block.block!.features].join(" "),
        query(),
      ),
    ),
  )
  const filtered = createMemo(() => matching().filter((block) => group() === "All" || block.block!.group === group()))
  const [mounted, setMounted] = createSignal<ReadonlySet<string>>(
    new Set(orderedBlocks.slice(0, 2).map((item) => item.name)),
  )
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
                onClick={() => group() !== item && setGroup(item)}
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
          <span class="sr-only" role="status" aria-live="polite">
            {filtered().length} {filtered().length === 1 ? "block" : "blocks"}
          </span>
          <div ref={viewGroup} class="showcase-view" role="group" aria-label="View">
            <span class="nav-indicator showcase-view-indicator" ref={viewIndicator} aria-hidden="true" />
            <button type="button" aria-pressed={view() === "live" ? "true" : "false"} onClick={() => setView("live")}>
              Live
            </button>
            <button type="button" aria-pressed={view() === "index" ? "true" : "false"} onClick={() => setView("index")}>
              Index
            </button>
          </div>
        </div>
      </div>

      <Show
        when={filtered().length}
        fallback={
          <EmptyResult
            query={query()}
            group={group()}
            noun="blocks"
            elsewhere={matching().length}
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
    </article>
  )
}

export { Blocks, Exhibit }
