import { useSegmentedIndicator } from "../lib/motion"
import { MotionTitle, type TitlePicture } from "../lib/motion-title"
import { openSearch } from "../lib/search"
import { Show, For } from "solid-js"
import { ClearIcon, FilterIcon } from "../lib/icons"
import type { useCollectionState } from "../lib/collection-state"
import type { FilterInput } from "../lib/filter-input"

export function ShowcaseHead(props: { title: string; count: number; pictures?: TitlePicture[] }) {
  return (
    <header class="showcase-head" data-agent-hidden>
      <MotionTitle title={props.title} pictures={props.pictures} />
      <span class="showcase-total" aria-hidden="true">
        {String(props.count).padStart(2, "0")}
      </span>
    </header>
  )
}

export function CollectionFilter(props: FilterInput & { placeholder?: string }) {
  return (
    <div class="showcase-filter-input">
      <FilterIcon />
      <input
        ref={(el) => props.filterRef(el)}
        type="search"
        aria-label={"Filter " + props.noun}
        aria-keyshortcuts="/"
        placeholder={props.placeholder ?? "Filter"}
        value={props.query()}
        onInput={(event) => props.setQuery(event.currentTarget.value)}
        onKeyDown={(event) => props.onFilterKeyDown(event)}
      />
      <kbd class="showcase-filter-key" aria-hidden="true">
        /
      </kbd>
      <Show when={props.query()}>
        <button type="button" class="showcase-clear-btn" aria-label="Clear filter" onClick={() => props.setQuery("")}>
          <ClearIcon />
        </button>
      </Show>
    </div>
  )
}

export function ViewSwitch(props: { view: "live" | "index"; setView: (view: "live" | "index") => void }) {
  let viewGroup: HTMLDivElement | undefined
  let viewIndicator: HTMLSpanElement | undefined
  useSegmentedIndicator(
    () => viewGroup,
    () => viewIndicator,
    () => props.view,
  )
  return (
    <div ref={viewGroup} class="showcase-view" role="group" aria-label="View">
      <span class="nav-indicator showcase-view-indicator" ref={viewIndicator} aria-hidden="true" />
      <button
        type="button"
        aria-label="Demos"
        title="Demos"
        aria-pressed={props.view === "live" ? "true" : "false"}
        onClick={() => props.setView("live")}
      >
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
          <rect x="1.5" y="1.5" width="5" height="5" rx="1.25" />
          <rect x="9.5" y="1.5" width="5" height="5" rx="1.25" />
          <rect x="1.5" y="9.5" width="5" height="5" rx="1.25" />
          <rect x="9.5" y="9.5" width="5" height="5" rx="1.25" />
        </svg>
      </button>
      <button
        type="button"
        aria-label="List"
        title="List"
        aria-pressed={props.view === "index" ? "true" : "false"}
        onClick={() => props.setView("index")}
      >
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <path d="M2 3h.5M2 8h.5M2 13h.5M6 3h8M6 8h8M6 13h8" />
        </svg>
      </button>
    </div>
  )
}

export function CollectionToolbar(props: {
  state: ReturnType<typeof useCollectionState>
  groups: string[]
  count: number
  total: number
  label: string
}) {
  const { group, setGroup, search, view, setView } = props.state
  let filters: HTMLDivElement | undefined
  let indicator: HTMLSpanElement | undefined
  useSegmentedIndicator(
    () => filters,
    () => indicator,
    group,
  )
  return (
    <div class="showcase-toolbar" data-agent-hidden>
      <div class="showcase-filters" ref={filters} role="group" aria-label={props.label}>
        <span class="nav-indicator showcase-filter-indicator" ref={indicator} aria-hidden="true" />
        <For each={props.groups}>
          {(cat) => (
            <button
              type="button"
              class="showcase-filter"
              aria-pressed={group() === cat ? "true" : "false"}
              onClick={() => setGroup(cat)}
            >
              {cat}
            </button>
          )}
        </For>
      </div>
      <div class="showcase-subbar">
        <CollectionFilter {...search} />
        <ViewSwitch view={view()} setView={setView} />
        <span class="sr-only" role="status" aria-live="polite">
          {props.count} of {props.total} {search.noun}
        </span>
      </div>
    </div>
  )
}

export function EmptyResult(props: {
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
          No {[props.group, props.noun].filter(Boolean).join(" ")} match “{props.query.trim()}”.
        </p>
        <p class="showcase-empty-actions">
          <button type="button" onClick={() => props.showAll()}>
            Show {props.elsewhere} elsewhere
          </button>
          <button type="button" onClick={() => props.clear()}>
            Clear filter
          </button>
        </p>
      </Show>
    </div>
  )
}
