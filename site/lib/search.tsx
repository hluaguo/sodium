import type { JSX } from "@solidjs/web"
import { createSignal, lazy, Loading, onSettled, Show } from "solid-js"
import { runPageShortcut } from "./commands"
import { isMac, isSiteShortcut } from "./keys"

const SearchDialog = lazy(() => import("./search-dialog"))
const [requested, setRequested] = createSignal(false)
const [open, setOpen] = createSignal(false)
const [searchText, setSearchText] = createSignal("")

function openSearch(query = "") {
  setSearchText(query)
  setRequested(true)
  setOpen(true)
}

function closeSearch() {
  setOpen(false)
}

function warmSearch() {
  void SearchDialog.preload().catch(() => {})
}

function SearchPalette() {
  onSettled(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || document.querySelector(".frames-kit dialog[open]")) return
      if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === "k") {
        event.preventDefault()
        if (open()) closeSearch()
        else openSearch()
        return
      }
      if (open()) return
      if (runPageShortcut(event)) return
      if ((event.key === "/" || event.key === "?") && isSiteShortcut(event)) {
        event.preventDefault()
        openSearch()
      }
    }
    addEventListener("keydown", onKey)
    return () => removeEventListener("keydown", onKey)
  })

  return (
    <Show when={requested()}>
      <Loading>
        <SearchDialog
          open={open()}
          query={searchText()}
          onSearch={setSearchText}
          onOpenChange={(next) => {
            if (next) setOpen(true)
            else closeSearch()
          }}
          close={closeSearch}
        />
      </Loading>
    </Show>
  )
}

function SearchTrigger(props: { children: JSX.Element }) {
  return (
    <button
      type="button"
      class="search-trigger"
      onPointerEnter={warmSearch}
      onFocus={warmSearch}
      onPointerDown={warmSearch}
      onClick={() => openSearch()}
      aria-label="Search Sodium"
      aria-keyshortcuts={isMac ? "Meta+K" : "Control+K"}
    >
      {props.children}
    </button>
  )
}

export { openSearch, SearchPalette, SearchTrigger }
