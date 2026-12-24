import { createSignal, Errored, For, lazy, Loading, onSettled, Show } from "solid-js"
import { Dynamic } from "@solidjs/web"
import index from "virtual:sodium-library"
import { groups } from "@registry/groups"
import { BasketButton } from "../lib/basket-button"
import { leaveTrail } from "../lib/bench"
import { getItem } from "../lib/catalog"
import { previewDemos } from "../lib/examples"
import { ArrowIcon } from "../lib/icons"
import type { LibraryItem } from "../lib/library-index"
import { flipVisibleCollection, useSegmentedIndicator } from "../lib/motion"
import { posterOf } from "../lib/posters"
import { prefetchComponent } from "../lib/prefetch"
import { isShelf, KINDS, noun, shelfTitle, SIZES } from "../lib/shelf"
import { useShelf } from "../lib/shelf-state"
import { titlePictures } from "../lib/stills"
import { playgrounds } from "../playgrounds"
import { path } from "../router"
import { AskWall } from "./ask-wall"
import { FitPreview } from "./home-showcase"
import { CollectionFilter, EmptyResult, ShowcaseHead, ViewSwitch } from "./showcase-head"
import "./showcase.css"
import "./shelf.css"

const PrimitiveDemo = lazy(() => import("./primitive-demo"))
const MotionPreview = lazy(() => import("./motion-preview"))

const covers: Record<string, string[]> = {
  Library: [
    "frame:sea-chart",
    "component:split-flap",
    "frame:verb-director",
    "component:line-chart",
    "frame:swiss-numeral",
  ],
  Frames: ["frame:swiss-numeral", "frame:sea-chart", "frame:loudhailer", "frame:fillmore", "frame:ocean-liner"],
  Components: [
    "component:line-chart",
    "component:color-picker",
    "component:split-flap",
    "component:orbit",
    "component:calendar",
  ],
  Blocks: [
    "block:image-compare",
    "block:product-configurator",
    "block:execution-inspector",
    "block:order-tracker",
    "block:media-queue",
  ],
  Templates: ["template:event-landing", "template:product-landing", "template:saas-landing", "template:portfolio"],
}
const pictures = (title: string) =>
  titlePictures(
    (covers[title] ?? []).flatMap((id) => index.items.find((item) => item.id === id) ?? []),
    5,
  )

function InterfacePreview(props: { item: LibraryItem }) {
  const item = getItem(props.item.name)!
  if (item.layer === "primitive") {
    if (groups.primitive.Controls.includes(item.name)) return <PrimitiveDemo name={item.name} title={item.title} />
    return (
      <div class="shelf-function">
        <code>{item.name}.ts</code>
        <p>{item.description}</p>
      </div>
    )
  }
  if (item.layer === "template") {
    return (
      <FitPreview item={item.name} layoutWidth={1280}>
        <div class="shelf-viewport">
          <Dynamic component={previewDemos[item.name]} />
        </div>
      </FitPreview>
    )
  }
  const block = item.layer === "block"
  const defaults = Object.fromEntries((item.controls ?? []).map((field) => [field.name, field.default]))
  return (
    <FitPreview block={block} item={item.name} layoutWidth={block ? 920 : item.showcase ? 640 : 360}>
      <Show when={item.layer === "component"} fallback={<Dynamic component={previewDemos[item.name]} />}>
        <Dynamic component={playgrounds[item.name]?.Demo} v={defaults} />
      </Show>
    </FitPreview>
  )
}

function FilmPreview(props: { name: string; anchor: HTMLAnchorElement }) {
  const [wanted, setWanted] = createSignal(!posterOf(props.name) || props.anchor.matches(":hover, :focus-visible"))
  onSettled(() => {
    const events = new AbortController()
    const want = () => setWanted(true)
    props.anchor.addEventListener("pointerenter", want, { signal: events.signal })
    props.anchor.addEventListener("focus", want, { signal: events.signal })
    return () => events.abort()
  })
  const poster = () => <img src={posterOf(props.name)} alt="" />
  return (
    <Show when={wanted()} fallback={poster()}>
      <Loading fallback={poster()}>
        <MotionPreview name={props.name} poster={posterOf(props.name)} anchor={props.anchor} />
      </Loading>
    </Show>
  )
}

function DemoPreview(props: { item: LibraryItem }) {
  const [loaded, setLoaded] = createSignal(false)
  onSettled(() => {
    const show = () => setLoaded(true)
    const demo = previewDemos[props.item.name]
    if (demo) void demo.preload().then(show, show)
    else show()
  })
  return (
    <Show when={loaded() && isShelf(path())}>
      <InterfacePreview item={props.item} />
    </Show>
  )
}

function Tile(props: {
  item: LibraryItem
  list: boolean
  note: boolean
  observe: (node: HTMLElement, visible: (next: boolean) => void) => () => void
}) {
  let tile!: HTMLLIElement
  let anchor!: HTMLAnchorElement
  let media: HTMLDivElement | undefined
  const [near, setNear] = createSignal(false)
  const film = () => props.item.group === "Frames"
  const warm = () => {
    if (!film()) prefetchComponent(props.item.name)
  }
  onSettled(() => props.observe(tile, setNear))
  return (
    <li ref={tile} data-collection-key={props.item.id}>
      <Show when={!props.list}>
        <div class="shelf-media" ref={media} inert aria-hidden="true">
          <Show when={near()}>
            <Errored fallback={() => <span>{props.item.title}</span>}>
              <Loading>
                <Show when={film()} fallback={<DemoPreview item={props.item} />}>
                  <FilmPreview name={props.item.name} anchor={anchor} />
                </Show>
              </Loading>
            </Errored>
          </Show>
        </div>
      </Show>
      <a
        class="shelf-link"
        ref={anchor}
        href={props.item.href}
        onPointerEnter={warm}
        onFocus={warm}
        data-shelf-link
        data-agent-hidden
      >
        <strong>{props.item.title}</strong>
        <Show when={props.note}>
          <span>{props.item.note}</span>
        </Show>
        <Show when={props.list}>
          <p>{props.item.description}</p>
        </Show>
      </a>
      <BasketButton id={props.item.id} title={props.item.title} from={() => media ?? null} />
    </li>
  )
}

function Segments<T extends string>(props: {
  label: string
  options: { value: T; label: string; hint?: string }[]
  value: T
  onChange: (value: T) => void
}) {
  let group: HTMLDivElement | undefined
  let indicator: HTMLSpanElement | undefined
  useSegmentedIndicator(
    () => group,
    () => indicator,
    () => props.value,
  )
  return (
    <div class="segmented shelf-segments" role="group" aria-label={props.label} ref={group}>
      <span class="nav-indicator segmented-indicator" ref={indicator} aria-hidden="true" />
      <For each={props.options}>
        {(option) => (
          <button
            type="button"
            title={option.hint}
            aria-pressed={props.value === option.value ? "true" : "false"}
            onClick={() => props.onChange(option.value)}
          >
            {option.label}
          </button>
        )}
      </For>
    </div>
  )
}

export default function Shelf() {
  let stage: HTMLDivElement | undefined
  let bar!: HTMLDivElement
  const shelf = useShelf((mutate) => {
    const top = stage?.getBoundingClientRect().top ?? 0
    const line = bar.getBoundingClientRect().bottom
    if (top < line) window.scrollBy({ top: top - line, behavior: "instant" })
    return flipVisibleCollection(stage, mutate)
  })
  const title = () => shelfTitle(shelf.place())
  const mixed = () => shelf.place().kind !== "interface" || shelf.place().size === "any"
  const open = () => shelf.place().kind === "all" && shelf.place().size === "any" && !shelf.state().topic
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
  onSettled(() => () => observer.disconnect())
  const showMore = () => {
    const links = stage!.querySelectorAll("[data-shelf-link]").length
    shelf.more()
    requestAnimationFrame(() =>
      stage!.querySelectorAll<HTMLElement>("[data-shelf-link]")[links]?.focus({ preventScroll: true }),
    )
  }

  return (
    <article
      class="showcase shelf"
      onClick={(event) => {
        if (!(event.target as Element).closest("a[href]")) return
        const ids = shelf.narrowed() ? shelf.found().map((item) => item.id) : undefined
        leaveTrail({ href: shelf.href(), ids })
      }}
    >
      <Show when={title()} keyed>
        {(name) => <ShowcaseHead title={name} count={shelf.found().length} pictures={pictures(name)} />}
      </Show>
      <div class="shelf-bar" ref={bar} data-agent-hidden>
        <Segments label="Kind" options={KINDS} value={shelf.place().kind} onChange={shelf.setKind} />
        <Segments label="Size" options={SIZES} value={shelf.place().size} onChange={shelf.setSize} />
        <Show when={!open()}>
          <CollectionFilter {...shelf.search} placeholder={"Filter " + noun(shelf.place())} />
        </Show>
        <ViewSwitch view={shelf.state().view} setView={(view) => shelf.change({ view })} />
        <span class="sr-only" role="status" aria-live="polite">
          {shelf.found().length} of {shelf.total()} {noun(shelf.place())}
        </span>
      </div>
      <Show when={shelf.topics().length > 1 || shelf.place().kind === "motion"}>
        <div class="shelf-topics" role="group" aria-label="Topic" data-agent-hidden>
          <For each={shelf.topics()}>
            {(topic) => (
              <button
                type="button"
                aria-pressed={shelf.state().topic === topic ? "true" : "false"}
                onClick={() => shelf.change({ topic: shelf.state().topic === topic ? "" : topic })}
              >
                {topic}
              </button>
            )}
          </For>
          <Show when={shelf.place().kind === "motion"}>
            <span class="shelf-guides">
              <a href="/frames/films">
                Films <ArrowIcon />
              </a>
              <a href="/frames/styles">
                Styles <ArrowIcon />
              </a>
              <a href="/frames/guide">
                Quick start <ArrowIcon />
              </a>
            </span>
          </Show>
        </div>
      </Show>
      <Show when={open()}>
        <AskWall items={index.items} found={shelf.found()} search={shelf.search} />
      </Show>
      <div class="shelf-stage" ref={stage}>
        <For
          each={shelf.found().length ? shelf.sections() : []}
          keyed={(section) => section.title}
          fallback={
            <EmptyResult
              query={shelf.state().query}
              group={shelf.state().topic}
              noun={noun(shelf.place())}
              elsewhere={shelf.elsewhere()}
              showAll={() => shelf.change({ kind: "all", size: "any", topic: "" })}
              clear={() => shelf.search.setQuery("")}
            />
          }
        >
          {(section) => (
            <section>
              <Show when={section().title}>
                <h2 class="showcase-family-title" data-agent-hidden>
                  {section().title}
                </h2>
              </Show>
              <ul class="shelf-items" data-view={shelf.state().view} data-size={shelf.place().size}>
                <For each={section().items}>
                  {(item) => (
                    <Tile item={item} list={shelf.state().view === "index"} note={mixed()} observe={observe} />
                  )}
                </For>
              </ul>
            </section>
          )}
        </For>
      </div>
      <Show when={shelf.hidden() > 0}>
        <button type="button" class="shelf-more" onClick={showMore} data-agent-hidden>
          Show {Math.min(shelf.hidden(), 48)} more of {shelf.hidden()}
        </button>
      </Show>
    </article>
  )
}
