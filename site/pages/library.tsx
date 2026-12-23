import { createMemo, createSignal, Errored, For, lazy, Loading, onSettled, Show } from "solid-js"
import { Dynamic } from "@solidjs/web"
import index from "virtual:sodium-library"
import { groups } from "@registry/groups"
import { posterURL, saved, seconds } from "../../frames/kit/library/catalog"
import { savePiece } from "../../frames/kit/library/ui"
import { getItem } from "../lib/catalog"
import { useCollectionState } from "../lib/collection-state"
import { useComponentBookmarks } from "../lib/component-bookmarks"
import { LIBRARY_TYPES } from "../lib/nav-sections"
import { matchesAsk } from "../lib/movements"
import type { LibraryItem } from "../lib/library-index"
import { previewDemos } from "../lib/examples"
import { flipVisibleCollection } from "../lib/motion"
import { playgrounds } from "../playgrounds"
import { AskWall } from "./ask-wall"
import { FitPreview } from "./home-showcase"
import { MotionPreview } from "./motion-preview"
import { titlePictures } from "../lib/stills"
import { ShowcaseHead, CollectionToolbar, EmptyResult } from "./showcase-head"
import "./showcase.css"
import "./library.css"

const PrimitiveDemo = lazy(() => import("./primitive-demo"))
const filters = ["All", "Saved", "Frames", "Components", "Blocks", "Templates", "Primitives"]
const highlights = [
  "block:agent-composer",
  "frame:verb-director",
  "component:split-flap",
  "frame:sea-chart",
  "block:execution-inspector",
  "frame:kiln-turn",
  "component:orbit",
  "frame:swiss-numeral",
  "block:diff-review",
  "frame:question-field",
  "template:portfolio",
  "frame:playbill",
  "primitive:slide-control",
  "frame:receipt",
  "component:easing-editor",
  "frame:curve-editor",
]

function arrange() {
  const remaining = new Map(index.items.map((item) => [item.id, item]))
  const first: LibraryItem[] = []
  for (const key of highlights) {
    const item = remaining.get(key)
    if (item) first.push(item)
    remaining.delete(key)
  }
  const rest = filters.slice(2).flatMap((group) => {
    const items = Array.from(remaining.values()).filter((item) => item.group === group)
    return items.map((item, i) => ({ item, position: (i + 0.5) / items.length }))
  })
  return [...first, ...rest.sort((a, b) => a.position - b.position).map((row) => row.item)]
}
const library = arrange()
const terms = new Map(
  library.map((item) => [item.id, [item.title, item.type, item.group, item.description, ...item.keywords].join(" ")]),
)

const covers = titlePictures(
  ["frame:sea-chart", "component:split-flap", "frame:verb-director", "component:line-chart", "frame:swiss-numeral"].map(
    (id) => library.find((item) => item.id === id)!,
  ),
  5,
)

function InterfacePreview(props: { item: LibraryItem }) {
  const item = getItem(props.item.name)!
  if (item.layer === "primitive") {
    if (groups.primitive.Controls.includes(item.name)) return <PrimitiveDemo name={item.name} title={item.title} />
    return (
      <div class="library-function">
        <code>{item.name}.ts</code>
        <p>{item.description}</p>
      </div>
    )
  }
  if (item.layer === "template") {
    return (
      <FitPreview item={item.name} layoutWidth={1280}>
        <div class="library-viewport">
          <Dynamic component={previewDemos[item.name]} />
        </div>
      </FitPreview>
    )
  }
  const block = item.layer === "block"
  const defaults = Object.fromEntries((item.controls ?? []).map((field) => [field.name, field.default]))
  return (
    <FitPreview block={block} item={item.name} layoutWidth={block ? 920 : item.showcase ? 680 : 448}>
      <Show when={item.layer === "component"} fallback={<Dynamic component={previewDemos[item.name]} />}>
        <Dynamic component={playgrounds[item.name]?.Demo} v={defaults} />
      </Show>
    </FitPreview>
  )
}

function LibraryCard(props: {
  item: LibraryItem
  saved: boolean
  toggle: (trigger: HTMLButtonElement) => void
  list: boolean
  observe: (node: HTMLElement, visible: (next: boolean) => void) => () => void
}) {
  let card!: HTMLLIElement
  let anchor!: HTMLAnchorElement
  const [near, setNear] = createSignal(false)
  const frame = () => props.item.group === "Frames"
  onSettled(() => props.observe(card, setNear))
  return (
    <li ref={card} data-collection-key={props.item.id}>
      <Show when={!props.list}>
        <div class="library-media" inert aria-hidden="true" data-layer={props.item.group}>
          <Show when={near()}>
            <Errored fallback={() => <span>{props.item.title}</span>}>
              <Loading>
                <Show when={frame()} fallback={<InterfacePreview item={props.item} />}>
                  <MotionPreview name={props.item.name} poster={posterURL(props.item.name)} anchor={anchor} />
                </Show>
              </Loading>
            </Errored>
          </Show>
        </div>
      </Show>
      <a class="library-link" ref={anchor} href={props.item.href} data-agent-hidden>
        <strong>{props.item.title}</strong>
        <span>
          {props.item.type}
          {props.item.duration && props.item.type !== "Music rule" ? " · " + seconds(props.item.duration) : ""}
        </span>
        <Show when={props.list}>
          <p>{props.item.description}</p>
        </Show>
      </a>
      <button
        data-agent-hidden
        data-catalog-bookmark
        class="icon-btn library-save"
        type="button"
        aria-label={"Save " + props.item.title}
        aria-pressed={props.saved ? "true" : "false"}
        title={props.saved ? "Remove bookmark" : "Save to library"}
        onClick={(event) => props.toggle(event.currentTarget)}
      >
        <svg
          viewBox="0 0 20 20"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linejoin="round"
          fill={props.saved ? "currentColor" : "none"}
          aria-hidden="true"
        >
          <path d="M5 3.75C5 3 5.5 2.5 6.25 2.5h7.5C14.5 2.5 15 3 15 3.75V17l-5-3.5L5 17Z" />
        </svg>
      </button>
    </li>
  )
}

export default function Library() {
  let list: HTMLUListElement | undefined
  const state = useCollectionState({
    groups: filters,
    noun: "library",
    onFilterChange: (mutate) => flipVisibleCollection(list, mutate),
  })
  const bookmarks = useComponentBookmarks(() => state.group() === "Saved")
  const [frames, setFrames] = createSignal(new Set(saved))
  const isSaved = (item: LibraryItem) =>
    item.group === "Frames" ? frames().has(item.name) : bookmarks.pressed(item.name)
  function toggle(item: LibraryItem, trigger: HTMLButtonElement) {
    if (item.group === "Frames") savePiece(item.name)
    else bookmarks.toggle(item.name, !isSaved(item), trigger)
  }
  const results = createMemo(() => library.filter((item) => matchesAsk(terms.get(item.id)!, state.query())))
  const items = createMemo(() =>
    results().filter((item) => {
      const group = state.group()
      if (group === "Saved") return item.group === "Frames" ? isSaved(item) : bookmarks.includes(item.name)
      return group === "All" || item.group === group
    }),
  )
  const more = () => {
    const type = LIBRARY_TYPES.find(({ label }) => label === state.group())
    return type && { href: type.href, label: type.more }
  }
  const targets = new WeakMap<Element, (next: boolean) => void>()
  const observer = new IntersectionObserver(
    (records) => {
      for (const record of records) targets.get(record.target)?.(record.isIntersecting)
    },
    { rootMargin: "240px 0px" },
  )
  const observe = (node: HTMLElement, visible: (next: boolean) => void) => {
    targets.set(node, visible)
    observer.observe(node)
    return () => observer.unobserve(node)
  }
  onSettled(() => {
    const sync = () => setFrames(new Set(saved))
    document.addEventListener("frames:saved", sync)
    return () => {
      observer.disconnect()
      document.removeEventListener("frames:saved", sync)
    }
  })
  return (
    <article class="showcase combined-library catalog">
      <ShowcaseHead title="Library" count={items().length} pictures={covers} />
      <AskWall items={library} found={results()} search={state.search} />
      <CollectionToolbar
        state={state}
        groups={filters}
        label="Filter the library"
        asked
        more={more()}
        count={items().length}
        total={library.length}
      />
      <Show when={!items().length}>
        <Show
          when={state.group() === "Saved" && !state.query().trim()}
          fallback={
            <EmptyResult
              query={state.query()}
              group={state.group()}
              noun="items"
              elsewhere={results().length}
              showAll={() => state.setGroup("All")}
              clear={() => state.setQuery("")}
            />
          }
        >
          <div class="showcase-empty" role="status">
            Bookmark an interface or a motion piece to keep it here.
          </div>
        </Show>
      </Show>
      <ul class="library-items" data-view={state.view()} ref={list}>
        <For each={items()}>
          {(item) => (
            <LibraryCard
              item={item}
              list={state.view() === "index"}
              observe={observe}
              saved={isSaved(item)}
              toggle={(button) => toggle(item, button)}
            />
          )}
        </For>
      </ul>
    </article>
  )
}
