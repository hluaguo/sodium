import { For, Show } from "solid-js"
import { PopoverTrigger } from "@ui-sdk/solid/popover"
import { Popover, PopoverContent } from "./popover"
import "./citation.css"

export type CitationSource = { title: string; url: string; description?: string }

export function sourceHost(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "")
  } catch {
    return url
  }
}

export type CitationProps = { sources: CitationSource[] }

/**
 * An inline source marker for a claim. Hover or focus it to preview where
 * the claim came from; several sources share one marker.
 */
export function Citation(props: CitationProps) {
  const host = () => sourceHost(props.sources[0]?.url ?? "")
  const more = () => props.sources.length - 1
  return (
    <Popover openOnHover delay={150} closeDelay={120}>
      <PopoverTrigger data-sd-citation="" aria-label={`Source: ${host()}${more() > 0 ? ` and ${more()} more` : ""}`}>
        <span>{host()}</span>
        <Show when={more() > 0}>
          <span data-sd-citation-more="">+{more()}</span>
        </Show>
      </PopoverTrigger>
      <PopoverContent data-sd-citation-content="">
        <ol data-sd-citation-list="">
          <For each={props.sources}>
            {(source) => (
              <li>
                <a href={source.url} target="_blank" rel="noreferrer">
                  <span data-sd-citation-host="">{sourceHost(source.url)}</span>
                  <strong>{source.title}</strong>
                  <Show when={source.description}>
                    <span data-sd-citation-description="">{source.description}</span>
                  </Show>
                </a>
              </li>
            )}
          </For>
        </ol>
      </PopoverContent>
    </Popover>
  )
}
