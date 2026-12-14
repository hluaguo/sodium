import type { JSX } from "@solidjs/web"
import { createSignal, Errored, lazy, Loading, onSettled, Show } from "solid-js"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { runPageShortcut } from "./commands"
import { isMac, isSiteShortcut } from "./keys"

const SearchCommands = lazy(() => import("./search-commands"))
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
  void SearchCommands.preload().catch(() => {})
}

function SearchPalette() {
  onSettled(() => {
    const onKey = (event: KeyboardEvent) => {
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
    <Dialog
      open={open()}
      onOpenChange={(next) => {
        if (next) setOpen(true)
        else closeSearch()
      }}
    >
      <DialogContent class="site-search" showClose={false} data-agent-hidden>
        <DialogTitle class="sr-only">Search Sodium</DialogTitle>
        <Show when={requested()}>
          <Errored
            fallback={(_, reset) => (
              <div class="site-search-field" role="alert">
                Search couldn’t load.
                <button type="button" class="link-button" onClick={() => reset()}>
                  Try again
                </button>
              </div>
            )}
          >
            <Loading
              fallback={
                <div class="site-search-field" aria-busy="true">
                  <input
                    class="search-pending"
                    aria-label="Search Sodium"
                    placeholder="Search or run a command…"
                    value={searchText()}
                    onInput={(event) => setSearchText(event.currentTarget.value)}
                  />
                  <kbd class="site-search-esc">esc</kbd>
                </div>
              }
            >
              <SearchCommands query={searchText()} onSearch={setSearchText} close={closeSearch} />
            </Loading>
          </Errored>
        </Show>
      </DialogContent>
    </Dialog>
  )
}

function SearchTrigger(props: { children: JSX.Element }) {
  return (
    <button
      type="button"
      data-sd-dock-item=""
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
