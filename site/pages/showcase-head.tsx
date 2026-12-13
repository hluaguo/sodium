import { Show } from "solid-js"
import { ClearIcon, FilterIcon } from "../lib/icons"
import type { useCollectionState } from "../lib/collection-state"
import type { JSX } from "@solidjs/web"

export function ShowcaseHead(props: { title: string; count: number; children: JSX.Element }) {
  return (
    <header class="showcase-head" data-agent-hidden>
      <h1 class="showcase-title">{props.title}</h1>
      <span class="showcase-total" aria-hidden="true">
        {String(props.count).padStart(2, "0")}
      </span>
      <p class="showcase-description">{props.children}</p>
    </header>
  )
}

export function CollectionFilter(props: ReturnType<typeof useCollectionState>["search"] & { placeholder?: string }) {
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
        onKeyDown={props.onFilterKeyDown}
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
