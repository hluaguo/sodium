import { Errored, For, Loading, Show } from "solid-js"
import { Dynamic } from "@solidjs/web"
import examples from "virtual:sodium-docs/examples"
import { previewDemos } from "./examples"
import { pageStyles, type PageLayout } from "./starter-layout"

export { readPageLayout } from "./starter-layout"

type CompositionProps = {
  items: string[]
  page: PageLayout
  embedded?: boolean
  selected?: string
  onSelect?: (id: string) => void
}

export function StarterComposition(props: CompositionProps) {
  return (
    <div class="sodium-page" data-gap={props.page.gap}>
      <style>{pageStyles}</style>
      <Show when={props.page.heading.trim()}>
        {(title) => <Dynamic component={props.embedded ? "h2" : "h1"}>{title()}</Dynamic>}
      </Show>
      <div class="sodium-grid">
        <For each={props.items}>
          {(id, index) => {
            const Example = previewDemos[id]
            const select = () => {
              if (id !== props.selected) props.onSelect?.(id)
            }
            return (
              <section
                aria-label={examples[id].title}
                data-span={props.page.widths[id] ?? 12}
                data-selected={id === props.selected ? "" : undefined}
                onPointerDown={select}
                onFocusIn={select}
              >
                <Errored
                  fallback={(_error, retry) => (
                    <button type="button" onClick={() => retry()} data-agent-hidden>
                      Retry {examples[id].title}
                    </button>
                  )}
                >
                  <Loading
                    fallback={
                      <span data-preview-loading data-agent-hidden>
                        Loading {examples[id].title}…
                      </span>
                    }
                  >
                    <Example
                      headingLevel={
                        props.page.heading.trim() ? (props.embedded ? 3 : 2) : props.embedded || index() > 0 ? 2 : 1
                      }
                    />
                  </Loading>
                </Errored>
              </section>
            )
          }}
        </For>
      </div>
    </div>
  )
}
