import { createMemo, For, Show } from "solid-js"
import { path } from "../router"
import { openSearch } from "./search"
import { suggestPages } from "./suggest"

export default function NotFound() {
  const matches = createMemo(() => suggestPages(path().replace(/\/$/, "").split("/").pop() ?? ""))
  return (
    <article class="doc not-found">
      <h1>Page not found</h1>
      <Show
        when={matches().length}
        fallback={
          <p class="lede">
            <button type="button" class="link-button" onClick={() => openSearch()}>
              Search Sodium
            </button>
            , <a href="/components">browse components</a> or <a href="/">go home</a>.
          </p>
        }
      >
        <p class="lede">Did you mean:</p>
        <ul class="not-found-suggestions">
          <For each={matches()}>
            {(match) => (
              <li>
                <a href={match.href}>
                  <strong>{match.title}</strong>
                  <span>{match.detail}</span>
                </a>
              </li>
            )}
          </For>
        </ul>
      </Show>
    </article>
  )
}
