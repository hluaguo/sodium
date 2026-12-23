import { Errored, Loading } from "solid-js"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import SearchCommands from "./search-commands"

export default function SearchDialog(props: {
  open: boolean
  query: string
  onSearch: (next: string) => void
  onOpenChange: (open: boolean) => void
  close: () => void
}) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent class="site-search" showClose={false} data-agent-hidden>
        <DialogTitle class="sr-only">Search Sodium</DialogTitle>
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
                  placeholder="Search UI, Frames and commands…"
                  value={props.query}
                  onInput={(event) => props.onSearch(event.currentTarget.value)}
                />
                <kbd class="site-search-esc">esc</kbd>
              </div>
            }
          >
            <SearchCommands query={props.query} onSearch={props.onSearch} close={props.close} />
          </Loading>
        </Errored>
      </DialogContent>
    </Dialog>
  )
}
