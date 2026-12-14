import { Errored, For, Loading, Show } from "solid-js"
import examples from "virtual:sodium-docs/examples"
import { previewDemos } from "./examples"
import { pageStyles, type PageLayout } from "./starter-layout"

export { readPageLayout } from "./starter-layout"

type CompositionProps = {
  items: string[]
  page: PageLayout
  selected?: string
  onSelect?: (id: string) => void
}

export function StarterComposition(props: CompositionProps) {
  return (
    <div class="sodium-page" data-gap={props.page.gap}>
      <style>{pageStyles}</style>
      <Show when={props.page.heading.trim()}>{(title) => <h1>{title()}</h1>}</Show>
      <div class="sodium-grid">
        <For each={props.items}>
          {(id) => {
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
                    <Example />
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
