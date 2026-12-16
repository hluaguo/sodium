import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@ui-sdk/solid/collapsible"
import { createEffect, createSignal, For, Match, onSettled, Switch } from "solid-js"
import { recipes } from "@registry/recipes"
import { itemHref, type RegistryItem } from "./catalog.ts"
import {
  BLOCK_GROUPS,
  COMPONENT_FAMILIES,
  CATALOG_COMPONENTS,
  orderedBlocks,
  blockItems,
  familyItems,
  PRIMITIVES,
  TEMPLATES,
} from "./discovery"
import { GUIDE_GROUPS, GUIDE_META } from "./guide-list"
import { ArrowLeftIcon } from "./icons"
import { slideIndicator, useGlide } from "./motion"
import { prefetchComponent } from "./prefetch"
import { path } from "../router"

export function GuideLinkGroups() {
  return (
    <For each={GUIDE_GROUPS}>
      {(group) => (
        <div class="guide-link-group" role="group" aria-label={group}>
          <div class="nav-title">{group}</div>
          <For each={GUIDE_META.filter((guide) => guide.group === group)}>
            {(guide) => (
              <a href={guide.href} aria-current={path().replace(/\/$/, "") === guide.href ? "page" : undefined}>
                {guide.title}
              </a>
            )}
          </For>
        </div>
      )}
    </For>
  )
}

function useIndicator(nav: () => HTMLElement | undefined, indicator: () => HTMLElement | undefined) {
  onSettled(() => {
    const el = nav()!
    const pill = indicator()!
    const onResize = () => slideIndicator(el, pill, el.querySelector("[data-glide]") ? "[data-glide]" : undefined)(true)
    const ro = new ResizeObserver(onResize)
    ro.observe(el)
    const content = el.querySelector(".sidebar-content")
    if (content) ro.observe(content)
    let live = true
    void document.fonts.ready.then(() => live && onResize())
    const frame = requestAnimationFrame(onResize)
    addEventListener("resize", onResize)
    el.addEventListener("transitionend", onResize)
    return () => {
      live = false
      cancelAnimationFrame(frame)
      ro.disconnect()
      removeEventListener("resize", onResize)
      el.removeEventListener("transitionend", onResize)
    }
  })
  createEffect(
    () => path(),
    () => {
      const n = nav()
      const i = indicator()
      if (!n || !i) return
      const frame = requestAnimationFrame(() => {
        if (!n.querySelector("[data-glide]")) slideIndicator(n, i)()
      })
      return () => cancelAnimationFrame(frame)
    },
  )
}

function SidebarGroup(props: { title: string; items: RegistryItem[] }) {
  const href = itemHref
  const active = () => props.items.some((item) => path().replace(/\/$/, "") === href(item))
  const [expanded, setExpanded] = createSignal(() => active())
  createEffect(
    () => [path(), active()] as const,
    ([, isActive]) => {
      setExpanded(isActive)
    },
  )
  return (
    <Collapsible class="sidebar-group" open={expanded()} onOpenChange={setExpanded}>
      <CollapsibleTrigger class="sidebar-group-toggle">
        <span>{props.title}</span>
        <span class="nav-count" aria-hidden="true">
          {props.items.length}
        </span>
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="m6 4 4 4-4 4" />
        </svg>
      </CollapsibleTrigger>
      <CollapsiblePanel class="sidebar-disclosure">
        <div class="sidebar-group-links">
          <For each={props.items}>
            {(item) => (
              <a
                href={href(item)}
                aria-current={path().replace(/\/$/, "") === href(item) ? "page" : undefined}
                onPointerEnter={() => prefetchComponent(item.name)}
                onFocus={() => prefetchComponent(item.name)}
              >
                {item.title}
              </a>
            )}
          </For>
        </div>
      </CollapsiblePanel>
    </Collapsible>
  )
}

function GuideSidebarLinks() {
  return (
    <>
      <GuideLinkGroups />
      <div class="sidebar-collections" role="group" aria-label="Collections">
        <a href="/primitives">
          Primitives <span class="nav-count">{PRIMITIVES.length}</span>
        </a>
        <a href="/components">
          Components <span class="nav-count">{CATALOG_COMPONENTS.length}</span>
        </a>
        <a href="/blocks">
          Blocks <span class="nav-count">{orderedBlocks.length}</span>
        </a>
        <a href="/templates">
          Templates <span class="nav-count">{TEMPLATES.length}</span>
        </a>
        <a href="/recipes">
          Recipes <span class="nav-count">{recipes.length}</span>
        </a>
      </div>
    </>
  )
}

export function CollectionLinks(props: { mode: "docs" | "components" | "blocks" | "templates" }) {
  return (
    <Switch fallback={<GuideSidebarLinks />}>
      <Match when={props.mode === "components"}>
        <a class="sidebar-back-link" href="/components">
          <ArrowLeftIcon />
          <span>All components</span>
        </a>
        <For each={COMPONENT_FAMILIES}>{(family) => <SidebarGroup title={family} items={familyItems(family)} />}</For>
      </Match>
      <Match when={props.mode === "blocks"}>
        <a class="sidebar-back-link" href="/blocks">
          <ArrowLeftIcon />
          <span>All blocks</span>
        </a>
        <For each={BLOCK_GROUPS}>{(group) => <SidebarGroup title={group} items={blockItems(group)} />}</For>
      </Match>
      <Match when={props.mode === "templates"}>
        <a class="sidebar-back-link" href="/templates">
          <ArrowLeftIcon />
          <span>All templates</span>
        </a>
        <SidebarGroup title="Pages" items={TEMPLATES} />
      </Match>
    </Switch>
  )
}

export default function Sidebar(props: { mode: "docs" | "components" | "blocks" | "templates" }) {
  let nav: HTMLElement | undefined
  let pill: HTMLSpanElement | undefined
  useIndicator(
    () => nav,
    () => pill,
  )
  useGlide(
    () => nav,
    () => pill,
  )
  const scrollActiveIntoView = () => {
    const current = nav?.querySelector<HTMLElement>('[aria-current="page"]')
    if (!current || !nav) return
    const top = current.getBoundingClientRect().top - nav.getBoundingClientRect().top + nav.scrollTop
    if (top < nav.scrollTop + 40 || top > nav.scrollTop + nav.clientHeight - 80) {
      nav.scrollTop = Math.max(0, top - nav.clientHeight / 3)
    }
  }
  onSettled(() => {
    scrollActiveIntoView()
    const wrap = nav?.parentElement
    const layout = wrap?.parentElement
    if (!wrap || !layout) return
    let available = ""
    let wrapTop = Number.parseFloat(getComputedStyle(wrap).top) || 0
    let frame = 0
    const updateClearance = () => {
      frame = 0
      const next = `${Math.max(0, layout.getBoundingClientRect().bottom - wrapTop)}px`
      if (next === available) return
      available = next
      layout.style.setProperty("--layout-remaining", next)
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(updateClearance)
    }
    const onResize = () => {
      wrapTop = Number.parseFloat(getComputedStyle(wrap).top) || 0
      schedule()
    }
    updateClearance()
    const observer = new ResizeObserver(onResize)
    observer.observe(layout)
    addEventListener("scroll", schedule, { passive: true })
    addEventListener("resize", onResize, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      removeEventListener("scroll", schedule)
      removeEventListener("resize", onResize)
    }
  })
  createEffect(
    () => [path(), props.mode] as const,
    () => {
      requestAnimationFrame(scrollActiveIntoView)
    },
  )
  return (
    <div class="sidebar-wrap" data-agent-hidden>
      <nav
        class="sidebar"
        aria-label={
          props.mode === "blocks"
            ? "Blocks"
            : props.mode === "templates"
              ? "Templates"
              : props.mode === "components"
                ? "Components"
                : "Docs"
        }
        ref={nav}
      >
        <span class="nav-indicator sidebar-glide" aria-hidden="true" ref={pill} />
        <div class="sidebar-content">
          <CollectionLinks mode={props.mode} />
        </div>
      </nav>
    </div>
  )
}
