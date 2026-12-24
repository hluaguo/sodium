import { createEffect, For, onSettled } from "solid-js"
import { recipes } from "@registry/recipes"
import { works } from "../playground/works"
import { CATALOG_COMPONENTS, MOTIONS, orderedBlocks, PRIMITIVES, TEMPLATES } from "./discovery"
import { GUIDE_GROUPS, GUIDE_META } from "./guide-list"
import { slideIndicator, useGlide } from "./motion"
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

function GuideSidebarLinks() {
  return (
    <>
      <GuideLinkGroups />
      <div class="sidebar-collections" role="group" aria-label="Collections">
        <a href="/motion">
          Motion and sound <span class="nav-count">{MOTIONS.length}</span>
        </a>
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
        <a href="/playground">
          Playground <span class="nav-count">{works.length}</span>
        </a>
        <a href="/frames/">Sodium Frames</a>
      </div>
    </>
  )
}

export default function Sidebar() {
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
  onSettled(scrollActiveIntoView)
  createEffect(path, () => {
    requestAnimationFrame(scrollActiveIntoView)
  })
  return (
    <div class="sidebar-wrap" data-agent-hidden>
      <nav class="sidebar" aria-label="Docs" ref={nav}>
        <span class="nav-indicator sidebar-glide" aria-hidden="true" ref={pill} />
        <div class="sidebar-content">
          <GuideSidebarLinks />
        </div>
      </nav>
    </div>
  )
}
