import { createEffect, onSettled, Show } from "solid-js"
import { getItem, itemHref } from "../lib/catalog"
import { toggleBasket } from "../lib/basket"
import { interfaceFor } from "../lib/library-pairs"
import { theme } from "../lib/theme"
import { path } from "../router"
import { mountLibrary } from "../../frames/kit/library/mount"
import "../../frames/kit/library/site.css"
import "./frames.css"

export default function Frames(props: { piece?: boolean }) {
  let host!: HTMLDivElement
  let content!: HTMLDivElement
  let library: ReturnType<typeof mountLibrary> | undefined
  let opened = ""
  const open = () => {
    opened = location.pathname
    library?.open()
  }
  onSettled(() => {
    library = mountLibrary(content, host, {
      base: "/frames/",
      pick: {
        icon: "basket",
        label: (name) => "Add " + name + " to basket",
        words: ["Add to basket", "In your basket"],
        toggle: (id, from) =>
          toggleBasket("frame:" + id, from.closest(".obtain") ? host.querySelector("canvas") : from),
      },
      uiFor(id) {
        const name = interfaceFor.get(id)
        const item = name ? getItem(name) : undefined
        return item ? { title: item.title, href: itemHref(item) } : undefined
      },
    })
    open()
    const sync = () => {
      if (location.pathname === opened) open()
    }
    window.addEventListener("popstate", sync, { capture: true })
    window.addEventListener("collectionnavigation", sync)
    return () => {
      window.removeEventListener("popstate", sync, { capture: true })
      window.removeEventListener("collectionnavigation", sync)
      library?.close()
    }
  })
  createEffect(path, (next) => {
    if (library && next !== opened && next.startsWith("/frames/") && next !== "/frames/") open()
  })
  return (
    <div class="frames-kit frames-site" data-theme={theme()} ref={host}>
      <div class="frames-wrap">
        <Show when={!props.piece}>
          <nav class="frames-sections" aria-label="Frames" data-agent-hidden>
            <a href="/frames/">All frames</a>
            <a href="/frames/films">Films</a>
            <a href="/frames/styles">Styles</a>
            <a href="/frames/guide">Quick start</a>
            <button type="button" class="pill black" data-cli="">
              Use CLI
            </button>
          </nav>
        </Show>
        <div ref={content} data-frames-content="" tabindex={-1} />
      </div>
    </div>
  )
}
