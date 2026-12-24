import { createMemo, createSignal, For, lazy, Loading, onSettled, Show } from "solid-js"
import type { FilterInput } from "../lib/filter-input"
import { ClearIcon } from "../lib/icons"
import type { LibraryItem } from "../lib/library-index"
import { asks } from "../lib/movements"
import { filmStill, uiStill } from "../lib/stills"
import { posterOf } from "../lib/posters"
import "./ask-wall.css"

const MotionPreview = lazy(() => import("./motion-preview"))

const still = (item: LibraryItem) => (item.group === "Frames" ? filmStill(item.name) : uiStill(item.name))

function spread(items: LibraryItem[]) {
  const pictured = items.filter(still)
  const step = 37
  return Array.from({ length: pictured.length }, (_, i) => pictured[(i * step) % pictured.length]!)
}

function Tile(props: {
  item: LibraryItem
  style: Record<string, string>
  found: number
  asking: boolean
  shown: boolean
}) {
  let anchor!: HTMLAnchorElement
  const chosen = () => props.found >= 0
  const film = () => props.item.group === "Frames"
  return (
    <a
      ref={anchor}
      class="ask-tile"
      href={props.item.href}
      data-found={chosen() ? "" : undefined}
      tabindex={chosen() ? 0 : -1}
      aria-hidden={chosen() ? undefined : "true"}
      inert={props.asking && !chosen()}
      style={props.style}
    >
      <img loading={props.shown || chosen() ? "eager" : "lazy"} src={still(props.item)} alt="" />
      <Show when={chosen() && film()}>
        <span class="ask-film">
          <Loading>
            <MotionPreview
              name={props.item.name}
              poster={posterOf(props.item.name)}
              anchor={anchor}
              playing={props.found < 2}
            />
          </Loading>
        </span>
      </Show>
      <span class="ask-name">{props.item.title}</span>
    </a>
  )
}

export function AskWall(props: { items: LibraryItem[]; found: LibraryItem[]; search: FilterInput }) {
  let view!: HTMLDivElement
  const pool = spread(props.items)
  const [size, setSize] = createSignal({ width: 1440, height: 560 })
  const asking = () => !!props.search.query().trim()
  const picks = createMemo(() => {
    const limit = size().width < 760 ? 4 : 6
    return asking()
      ? props.found
          .filter(still)
          .slice(0, limit)
          .map((item) => item.id)
      : []
  })
  const grid = () => {
    const { width, height } = size()
    const columns = width < 760 ? 5 : 10
    return { columns, rows: Math.ceil(height / ((width / columns) * 0.5625)) }
  }
  const place = (item: LibraryItem, i: number) => {
    const { width, height } = size()
    const { columns, rows } = grid()
    const narrow = width < 760
    const cell = width / columns
    const tall = height / rows
    const column = i % columns
    const row = Math.floor(i / columns)
    const x = (column + 0.5) * cell
    const y = (row + 0.5) * tall
    const seat = picks().indexOf(item.id)
    const unit = 320
    const far = Math.hypot(column - columns / 2, (row - rows / 2) * 1.6) / columns
    let transform = `translate(${x}px, ${y}px) scale(${(cell - 8) / unit})`
    let opacity = row < rows ? "1" : "0"
    if (asking()) {
      if (seat < 0) {
        transform = `translate(${x + (x - width / 2) * 0.4}px, ${y + (y - height / 2) * 0.4}px) scale(0.04)`
        opacity = "0"
      } else {
        const across = narrow ? 2 : 3
        const lines = Math.ceil(picks().length / across)
        const room = height - (narrow ? 172 : 184)
        const wide = Math.min((width - (narrow ? 32 : 96)) / across - 16, ((room / lines - 16) * 16) / 9)
        const line = Math.floor(seat / across)
        const inLine = Math.min(across, picks().length - line * across)
        const cx = width / 2 + ((seat % across) - (inLine - 1) / 2) * (wide + 16)
        const cy = 24 + room / 2 + (line - (lines - 1) / 2) * ((wide * 9) / 16 + 16)
        transform = `translate(${cx}px, ${cy}px) scale(${wide / unit})`
        opacity = "1"
      }
    }
    return { transform, opacity, "--far": far.toFixed(3) }
  }
  onSettled(() => {
    const measure = new ResizeObserver(() => setSize({ width: view.clientWidth, height: view.clientHeight }))
    measure.observe(view)
    requestAnimationFrame(() => (view.dataset.ready = ""))
    return () => measure.disconnect()
  })
  return (
    <section
      class="ask-wall"
      ref={view}
      data-asking={asking() ? "" : undefined}
      aria-label="Ask the library"
      data-agent-hidden
    >
      <For each={pool}>
        {(item, i) => (
          <Tile
            item={item}
            style={place(item, i())}
            found={picks().indexOf(item.id)}
            asking={asking()}
            shown={i() < grid().columns * grid().rows}
          />
        )}
      </For>
      <div class="ask-bar">
        <div class="ask-field">
          <input
            ref={(el) => props.search.filterRef(el)}
            type="search"
            aria-label="Ask for a movement or a name"
            aria-keyshortcuts="/"
            placeholder="Something that turns"
            autocomplete="off"
            value={props.search.query()}
            onInput={(event) => props.search.setQuery(event.currentTarget.value)}
            onKeyDown={props.search.onFilterKeyDown}
          />
          <Show when={asking()} fallback={<kbd aria-hidden="true">/</kbd>}>
            <button type="button" aria-label="Clear" onClick={() => props.search.setQuery("")}>
              <ClearIcon />
            </button>
          </Show>
        </div>
        <div class="ask-ideas" role="group" aria-label="Try a movement">
          <For each={asks}>
            {(ask) => (
              <button
                type="button"
                aria-pressed={props.search.query() === ask ? "true" : "false"}
                onClick={() => props.search.setQuery(props.search.query() === ask ? "" : ask)}
              >
                {ask.replace("Something that ", "")}
              </button>
            )}
          </For>
        </div>
      </div>
    </section>
  )
}
