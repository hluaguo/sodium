import { createSignal, createEffect, createMemo, For, Show } from "solid-js"
import { Button } from "@/components/ui/button"
import { primitiveNote } from "@registry/primitive-notes"
import { recipeHref, recipesFor } from "@registry/recipes"
import { installPrompt, resourcesFor, type RegistryItem } from "../lib/catalog.ts"
import { scrollSpy, scrollToSection } from "@/lib/sodium-scroll-spy"
import {
  itemHref,
  matchesCollection,
  searchTerms,
  PRIMITIVE_GROUPS,
  PRIMITIVES,
  primitiveConsumers,
} from "../lib/discovery"
import { LoadFallback, SourceFile } from "../lib/code"
import { useApi } from "../lib/docs-cache"
import { useCollectionState } from "../lib/collection-state"
import { CodeIcon } from "../lib/icons"
import { notify } from "../lib/notify"
import { CopyButton, SparkIcon } from "../lib/copy"
import { framework } from "../lib/framework"
import { tokenSystem } from "../lib/token-system"
import { prefetchComponent } from "../lib/prefetch"
import { useGlide, useSegmentedIndicator } from "../lib/motion"
import { CollectionFilter, ShowcaseHead } from "./showcase-head"
import "./showcase.css"
import "./primitives.css"

const SHOWN = 6
const content = new Map(
  PRIMITIVE_GROUPS.flatMap((group) =>
    group.items.map(
      (item) =>
        [
          item.name,
          [
            item.title,
            item.description,
            group.title,
            ...searchTerms(item),
            ...primitiveConsumers(item.name).map((consumer) => consumer.title),
            ...recipesFor(item.name).map((recipe) => recipe.title),
          ].join(" "),
        ] as const,
    ),
  ),
)

const CODE = /([A-Za-z]\w*\([^)]*\)|data-[a-z-]+)/
const segments = (text: string) => text.split(CODE).map((value, index) => ({ value, code: index % 2 === 1 }))

const prefetch = (item: RegistryItem) => {
  if (item.layer !== "primitive") prefetchComponent(item.name)
}

function ItemLinks(props: { label: string; items: RegistryItem[] }) {
  const [open, setOpen] = createSignal(false)
  const shown = () => props.items.slice(0, SHOWN)
  const hidden = () => props.items.length - SHOWN
  return (
    <Show when={props.items.length}>
      <div class="primitive-relation">
        <dt>{props.label}</dt>
        <dd>
          <For each={shown()}>
            {(item) => (
              <a href={itemHref(item)} onPointerEnter={() => prefetch(item)} onFocus={() => prefetch(item)}>
                {item.title}
              </a>
            )}
          </For>
          <Show when={hidden() > 0}>
            <button
              type="button"
              class="primitive-more"
              aria-expanded={open() ? "true" : "false"}
              onClick={() => setOpen((value) => !value)}
            >
              {open() ? "Show less" : `+${hidden()} more`}
            </button>
          </Show>
          <Show when={open()}>
            <span class="primitive-extra-links">
              <For each={props.items.slice(SHOWN)}>
                {(item) => (
                  <a href={itemHref(item)} onPointerEnter={() => prefetch(item)} onFocus={() => prefetch(item)}>
                    {item.title}
                  </a>
                )}
              </For>
            </span>
          </Show>
        </dd>
      </div>
    </Show>
  )
}

function PrimitiveCode(props: { item: RegistryItem }) {
  const [source, setSource] = createSignal(false)
  const api = useApi(() => props.item.name)
  const file = createMemo(() => {
    const docs = api.data()?.sources[framework()]
    if (!docs?.example) return
    return source() ? docs.files[0] : { target: "example.ts", load: docs.example }
  })
  const download = async () => {
    const name = props.item.name
    const library = framework()
    const tokens = tokenSystem()
    try {
      const { downloadPrimitive } = await import("../lib/starter-archive")
      await downloadPrimitive(name, library, tokens)
    } catch (error) {
      notify("Couldn’t download the primitive", {
        error: true,
        description: error instanceof Error ? error.message : "Check your connection and try again.",
      })
    }
  }
  return (
    <div class="primitive-code" id={"code-" + props.item.name}>
      <div class="primitive-tools">
        <div class="segmented" role="group" aria-label={props.item.title + " code"}>
          <button type="button" aria-pressed={!source() ? "true" : "false"} onClick={() => setSource(false)}>
            Usage
          </button>
          <button type="button" aria-pressed={source() ? "true" : "false"} onClick={() => setSource(true)}>
            Source
          </button>
        </div>
        <div class="primitive-files">
          <a href={resourcesFor(props.item, framework()).docs!} target="_blank" rel="noopener">
            Markdown
          </a>
          <a
            href={`/r/${framework()}/${props.item.name}.json`}
            target="_blank"
            rel="noopener"
            aria-label={`Registry JSON for ${props.item.title}`}
          >
            JSON
          </a>
          <Button size="sm" variant="outline" onClick={download}>
            Download ZIP
          </Button>
        </div>
      </div>
      <Show when={file()} fallback={<LoadFallback failed={api.failed()} retry={api.retry} />}>
        {(entry) => <SourceFile file={entry()} />}
      </Show>
      <Show when={!source() && primitiveNote(props.item.name)}>{(note) => <p class="primitive-desc">{note()}</p>}</Show>
    </div>
  )
}

function Primitive(props: { item: RegistryItem }) {
  const [expanded, setExpanded] = createSignal(false)
  const buildsOn = () => PRIMITIVES.filter((primitive) => props.item.registryDependencies.includes(primitive.name))
  const usedBy = () => primitiveConsumers(props.item.name)
  const recipes = createMemo(() => recipesFor(props.item.name))

  return (
    <li class="primitive" id={props.item.name}>
      <div class="primitive-name">
        <h3 data-toc-skip>
          <a href={itemHref(props.item)}>{props.item.title}</a>
        </h3>
        <code>{props.item.name}</code>
      </div>
      <div class="primitive-body">
        <p class="primitive-desc">
          <For each={segments(props.item.description)}>
            {(part) => (part.code ? <code>{part.value}</code> : part.value)}
          </For>
        </p>
        <Show when={buildsOn().length || usedBy().length || recipes().length}>
          <dl class="primitive-relations">
            <ItemLinks label="Builds on" items={buildsOn()} />
            <ItemLinks label="Used by" items={usedBy()} />
            <Show when={recipes().length}>
              <div class="primitive-relation">
                <dt>Recipes</dt>
                <dd>
                  <For each={recipes()}>{(recipe) => <a href={recipeHref(recipe)}>{recipe.title}</a>}</For>
                </dd>
              </div>
            </Show>
          </dl>
        </Show>
      </div>
      <div class="primitive-actions">
        <Button
          size="sm"
          variant="ghost"
          aria-label={"Code for " + props.item.title}
          aria-expanded={expanded() ? "true" : "false"}
          aria-controls={expanded() ? "code-" + props.item.name : undefined}
          onClick={() => setExpanded((current) => !current)}
        >
          <CodeIcon /> Code
        </Button>
        <CopyButton
          text={() => installPrompt(props.item.name, location.origin, framework(), tokenSystem())}
          label="Copy prompt"
          icon={<SparkIcon />}
        />
      </div>
      <Show when={expanded()}>
        <PrimitiveCode item={props.item} />
      </Show>
    </li>
  )
}

function Primitives() {
  const { query, setQuery, search } = useCollectionState({ noun: "primitives" })
  const matching = createMemo(
    () => new Set(PRIMITIVES.filter((item) => matchesCollection(content.get(item.name)!, query()))),
  )
  const visible = (group: (typeof PRIMITIVE_GROUPS)[number]) => group.items.filter((item) => matching().has(item))
  const sections = createMemo(() => PRIMITIVE_GROUPS.filter((group) => visible(group).length))
  const [active, setActive] = createSignal(PRIMITIVE_GROUPS[0]?.id ?? "")
  let rail: HTMLElement | undefined
  let railIndicator: HTMLSpanElement | undefined
  let groups: HTMLDivElement | undefined
  let rowIndicator: HTMLSpanElement | undefined
  createEffect(
    () => active(),
    () => {
      if (!rail || !matchMedia("(max-width: 900px)").matches) return
      const link = rail.querySelector<HTMLElement>('[aria-current="true"]')
      if (!link) return
      const frame = rail.getBoundingClientRect()
      const target = link.getBoundingClientRect()
      if (target.left < frame.left) rail.scrollLeft -= frame.left - target.left
      else if (target.right > frame.right) rail.scrollLeft += target.right - frame.right
    },
  )
  useSegmentedIndicator(
    () => rail,
    () => railIndicator,
    () => [active(), matching()],
    '[aria-current="true"]',
  )
  useGlide(
    () => groups,
    () => rowIndicator,
    "li.primitive",
  )
  createEffect(
    () => sections().map((group) => group.id),
    (ids) => (ids.length ? scrollSpy(ids, setActive, { offset: 0.3 }) : undefined),
  )

  return (
    <article class="showcase primitives-showcase" data-agent-hidden>
      <ShowcaseHead title="Primitives" count={PRIMITIVES.length}>
        Headless TypeScript helpers for your own markup. Open Code to copy an example, read the source or download a
        helper with its dependencies. <a href="/docs/introduction">How the layers fit together</a>
      </ShowcaseHead>
      <div class="primitive-search">
        <CollectionFilter {...search} placeholder="Filter primitives" />
        <span role="status">
          {matching().size} of {PRIMITIVES.length} primitives
        </span>
      </div>
      <Show when={!matching().size}>
        <div class="primitive-empty">
          <p>No primitives match “{query().trim()}”.</p>
          <Button variant="outline" size="sm" onClick={() => setQuery("")}>
            Show all primitives
          </Button>
        </div>
      </Show>
      <div class="primitives-layout">
        <nav class="primitives-rail" aria-label="Primitive groups" ref={rail}>
          <span class="nav-indicator primitives-rail-indicator" ref={railIndicator} aria-hidden="true" />
          <For each={sections()}>
            {(group) => (
              <a
                href={`#${group.id}`}
                aria-current={active() === group.id ? "true" : undefined}
                onClick={(event) => {
                  event.preventDefault()
                  setActive(group.id)
                  history.replaceState(history.state, "", `#${group.id}`)
                  scrollToSection(group.id)
                }}
              >
                {group.title}
                <span class="nav-count">{visible(group).length}</span>
              </a>
            )}
          </For>
        </nav>
        <div class="primitives-groups" ref={groups}>
          <span class="nav-indicator primitives-row-indicator" ref={rowIndicator} aria-hidden="true" />
          <For each={sections()}>
            {(group) => (
              <section class="primitive-group" id={group.id} aria-labelledby={`${group.id}-title`}>
                <h2 class="showcase-family-title" id={`${group.id}-title`}>
                  {group.title}
                </h2>
                <ul class="primitive-list">
                  <For each={visible(group)}>{(item) => <Primitive item={item} />}</For>
                </ul>
              </section>
            )}
          </For>
        </div>
      </div>
    </article>
  )
}

export { Primitives }
