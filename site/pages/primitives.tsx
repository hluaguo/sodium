import { createSignal, createEffect, For, onSettled, Show } from "solid-js"
import { installPrompt } from "@registry/agent-docs"
import { type RegistryItem } from "@registry/registry"
import { scrollSpy, scrollToSection } from "@/lib/sodium-scroll-spy"
import { itemHref, PRIMITIVE_GROUPS, PRIMITIVES, primitiveConsumers } from "../lib/discovery"
import { CopyButton, SparkIcon } from "../lib/copy"
import { framework } from "../lib/framework"
import { tokenSystem } from "../lib/token-system"
import { prefetchComponent } from "../lib/docs-cache"
import { useGlide, useSegmentedIndicator } from "../lib/motion"
import "./showcase.css"
import "./primitives.css"

const SHOWN = 6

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

function Primitive(props: { item: RegistryItem }) {
  const buildsOn = () => PRIMITIVES.filter((primitive) => props.item.registryDependencies.includes(primitive.name))
  const usedBy = () => primitiveConsumers(props.item.name)

  return (
    <li class="primitive" id={props.item.name}>
      <div class="primitive-name">
        <h3 data-toc-skip>{props.item.title}</h3>
        <code>{props.item.name}</code>
      </div>
      <div class="primitive-body">
        <p class="primitive-desc">
          <For each={segments(props.item.description)}>
            {(part) => (part.code ? <code>{part.value}</code> : part.value)}
          </For>
        </p>
        <Show when={buildsOn().length || usedBy().length}>
          <dl class="primitive-relations">
            <ItemLinks label="Builds on" items={buildsOn()} />
            <ItemLinks label="Used by" items={usedBy()} />
          </dl>
        </Show>
      </div>
      <div class="primitive-actions">
        <CopyButton
          text={() => installPrompt(props.item.name, location.origin, framework(), tokenSystem())}
          label="Copy prompt"
          icon={<SparkIcon />}
        />
        <a
          class="primitive-json"
          href={`/r/${framework()}/${props.item.name}.json`}
          target="_blank"
          aria-label={`Registry JSON for ${props.item.title}`}
        >
          JSON
        </a>
      </div>
    </li>
  )
}

function Primitives() {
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
    () => active(),
    '[aria-current="true"]',
  )
  useGlide(
    () => groups,
    () => rowIndicator,
    "li.primitive",
  )
  onSettled(() =>
    scrollSpy(
      PRIMITIVE_GROUPS.map((group) => group.id),
      setActive,
      { offset: 0.3 },
    ),
  )

  return (
    <article class="showcase primitives-showcase" data-agent-hidden>
      <header class="showcase-head">
        <h1 class="showcase-title">Primitives</h1>
        <p class="showcase-description">
          {PRIMITIVES.length} headless behaviors that Sodium components and blocks are built on. Each is one
          framework-free TypeScript file you can install alone and wire into your own markup.{" "}
          <a href="/docs/introduction">How the layers fit together</a>
        </p>
      </header>
      <div class="primitives-layout">
        <nav class="primitives-rail" aria-label="Primitive groups" ref={rail}>
          <span class="nav-indicator primitives-rail-indicator" ref={railIndicator} aria-hidden="true" />
          <For each={PRIMITIVE_GROUPS}>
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
                <span class="nav-count">{group.items.length}</span>
              </a>
            )}
          </For>
        </nav>
        <div class="primitives-groups" ref={groups}>
          <span class="nav-indicator primitives-row-indicator" ref={rowIndicator} aria-hidden="true" />
          <For each={PRIMITIVE_GROUPS}>
            {(group) => (
              <section class="primitive-group" id={group.id} aria-labelledby={`${group.id}-title`}>
                <h2 class="showcase-family-title" id={`${group.id}-title`}>
                  {group.title}
                </h2>
                <ul class="primitive-list">
                  <For each={group.items}>{(item) => <Primitive item={item} />}</For>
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
