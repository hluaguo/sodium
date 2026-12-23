import { onSettled } from "solid-js"
import { getItem, itemHref } from "../lib/catalog"
import { interfaceFor } from "../lib/library-pairs"
import { theme } from "../lib/theme"
import { mountLibrary } from "../../frames/kit/library/mount"
import { Billboard } from "./billboard"
import "../../frames/kit/library/site.css"
import "./frames.css"

export default function Frames() {
  let host!: HTMLDivElement
  let content!: HTMLDivElement
  onSettled(() =>
    mountLibrary(content, host, (id) => {
      const name = interfaceFor.get(id)
      const item = name ? getItem(name) : undefined
      return item ? { title: item.title, href: itemHref(item) } : undefined
    }),
  )
  return (
    <div class="frames-kit frames-site" data-theme={theme()} ref={host}>
      <Billboard />
      <div class="frames-wrap">
        <nav class="frames-sections" aria-label="Frames" data-agent-hidden>
          <a href="#/">Frames</a>
          <a href="#/styles">Styles</a>
          <a href="#/agents">Films</a>
          <a href="#/guide">Quick start</a>
          <button type="button" class="pill black" data-cli="">
            Use CLI
          </button>
        </nav>
        <div ref={content} data-frames-content="" tabindex={-1} />
      </div>
    </div>
  )
}
