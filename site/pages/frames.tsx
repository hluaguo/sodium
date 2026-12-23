import { createEffect, onSettled } from "solid-js"
import { getItem, itemHref } from "../lib/catalog"
import { interfaceFor } from "../lib/library-pairs"
import { theme } from "../lib/theme"
import { LibraryTypes } from "../lib/library-types"
import { path } from "../router"
import { mountLibrary } from "../../frames/kit/library/mount"
import { Billboard } from "./billboard"
import "../../frames/kit/library/site.css"
import "./frames.css"

export default function Frames() {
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
    if (library && next !== opened && next.startsWith("/frames/")) open()
  })
  return (
    <div class="frames-kit frames-site" data-theme={theme()} ref={host}>
      <LibraryTypes />
      <Billboard />
      <div class="frames-wrap">
        <nav class="frames-sections" aria-label="Frames" data-agent-hidden>
          <a href="/frames/">Gallery</a>
          <a href="/frames/styles">Styles</a>
          <a href="/frames/films">Films</a>
          <a href="/frames/guide">Quick start</a>
          <button type="button" class="pill black" data-cli="">
            Use CLI
          </button>
        </nav>
        <div ref={content} data-frames-content="" tabindex={-1} />
      </div>
    </div>
  )
}
