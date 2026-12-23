import { For, onSettled } from "solid-js"
import { path } from "../router"
import { LIBRARY_TYPES } from "./nav-sections"

export function LibraryTypes() {
  let nav!: HTMLElement
  onSettled(() => {
    const current = nav.querySelector<HTMLElement>('[aria-current="page"]')
    if (current) nav.scrollLeft = current.offsetLeft + current.offsetWidth / 2 - nav.clientWidth / 2
  })
  return (
    <nav ref={nav} class="library-types" aria-label="Library" data-agent-hidden>
      <a href="/library">All</a>
      <For each={LIBRARY_TYPES}>
        {(type) => (
          <a href={type.href} aria-current={path().startsWith(type.href) ? "page" : undefined}>
            {type.label}
          </a>
        )}
      </For>
    </nav>
  )
}
