import { itemPictures } from "../lib/stills"
import { createEffect, createMemo, createSignal, Errored, For, Loading, onSettled, Show } from "solid-js"
import { Dynamic } from "@solidjs/web"
import { installPrompt, partsOf, type RegistryItem } from "../lib/catalog.ts"
import { itemHref, LAYER_LABELS, TEMPLATES } from "../lib/discovery"
import { prefetchComponent } from "../lib/prefetch"
import { previewDemos } from "../lib/examples"
import { CopyButton, SparkIcon } from "../lib/copy"
import { framework } from "../lib/framework"
import { tokenSystem } from "../lib/token-system"
import { ArrowIcon } from "../lib/icons"
import { prefersReducedMotion, useGlide } from "../lib/motion"
import { LibraryTypes } from "../lib/library-types"
import { ShowcaseHead } from "./showcase-head"
import { DesktopPreview } from "../lib/desktop-preview"
import { ExpandIcon, FullPageStage } from "../lib/full-page-stage"
import { TemplateViewport } from "../lib/template-viewport"
import "./showcase.css"
import "./templates.css"

const LOCATE_DELAY = 160
const COLLAPSED_PARTS = 10

type Mark = { x: number; y: number; w: number; h: number; label: string }

const MARK_GAP = 6

function scrollerOf(el: HTMLElement, stage: HTMLElement) {
  for (let node = el.parentElement; node && node !== stage; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node)
    if ((overflowY === "auto" || overflowY === "scroll") && node.scrollHeight > node.clientHeight) return node
  }
  return null
}

function templateFromHash() {
  if (typeof location === "undefined" || !location.hash) return TEMPLATES[0]!.name
  const raw = location.hash.replace(/^#(?:template-)?/, "")
  return TEMPLATES.find((item) => item.name === raw)?.name
}

function TemplatePanel(props: { item: RegistryItem }) {
  const parts = createMemo(() => {
    const all = partsOf(props.item.name)
    return LAYER_LABELS.flatMap(([layer]) => all.filter((part) => part.layer === layer))
  })
  const [marks, setMarks] = createSignal<Mark[]>([])
  const [showAllParts, setShowAllParts] = createSignal(false)
  let stage: HTMLDivElement | undefined
  let anatomy: HTMLElement | undefined
  let glide: HTMLSpanElement | undefined
  let located: RegistryItem | null = null
  let scroller: HTMLElement | null = null
  let timer: ReturnType<typeof setTimeout> | undefined
  useGlide(
    () => anatomy,
    () => glide,
    "a",
  )

  const targets = (item: RegistryItem) =>
    stage ? [...stage.querySelectorAll<HTMLElement>(`[data-slot="${item.name}"]`)] : []

  const measure = () => {
    if (!stage || !located) return setMarks([])
    const box = stage.getBoundingClientRect()
    const next: Mark[] = []
    for (const el of targets(located)) {
      const rect = el.getBoundingClientRect()
      if (!rect.width || !rect.height) continue
      const clip = scrollerOf(el, stage)?.getBoundingClientRect() ?? box
      const top = Math.max(rect.top - MARK_GAP, clip.top)
      const bottom = Math.min(rect.bottom + MARK_GAP, clip.bottom)
      if (bottom - top < 16) continue
      next.push({
        x: rect.left - MARK_GAP - box.left,
        y: top - box.top,
        w: rect.width + MARK_GAP * 2,
        h: bottom - top,
        label: located.title,
      })
    }
    setMarks(next)
  }

  const follow = (next: HTMLElement | null) => {
    if (scroller === next) return
    scroller?.removeEventListener("scroll", measure)
    scroller = next
    scroller?.addEventListener("scroll", measure, { passive: true })
  }

  const locate = (item: RegistryItem | null) => {
    clearTimeout(timer)
    located = item
    measure()
    if (!item || !stage) return follow(null)
    const [first] = targets(item)
    if (!first) return follow(null)
    const area = scrollerOf(first, stage)
    follow(area)
    if (!area) return
    timer = setTimeout(() => {
      const view = area.getBoundingClientRect()
      const rect = first.getBoundingClientRect()
      if (rect.top >= view.top && rect.bottom <= view.bottom) return
      const scale = view.height / Math.max(1, area.clientHeight)
      const top = area.scrollTop + (rect.top - view.top) / scale - Math.min(128, area.clientHeight / 4)
      area.scrollTo({
        top: Math.max(0, top),
        behavior: prefersReducedMotion() ? "instant" : "smooth",
      })
    }, LOCATE_DELAY)
  }

  createEffect(
    () => props.item.name,
    () => {
      setShowAllParts(false)
      locate(null)
    },
  )

  onSettled(() => {
    const resize = new ResizeObserver(measure)
    if (stage) resize.observe(stage)
    return () => {
      clearTimeout(timer)
      resize.disconnect()
      follow(null)
    }
  })

  const [expanded, setExpanded] = createSignal(false)
  let expandButton: HTMLButtonElement | undefined
  const closeExpanded = () => {
    setExpanded(false)
    expandButton?.focus()
  }

  const enter = (item: RegistryItem) => {
    if (item.layer !== "primitive") prefetchComponent(item.name)
    locate(item)
  }

  const visibleParts = createMemo(() => (showAllParts() ? parts() : parts().slice(0, COLLAPSED_PARTS)))
  const hiddenCount = createMemo(() => Math.max(0, parts().length - visibleParts().length))

  return (
    <section
      class="template"
      role="tabpanel"
      id={`panel-${props.item.name}`}
      data-viewport={props.item.viewport}
      aria-labelledby={`tab-${props.item.name}`}
    >
      <header class="template-head" data-agent-hidden>
        <div class="template-heading">
          <div class="template-title-row">
            <h2
              class="template-title"
              aria-description={props.item.description}
              id={`template-${props.item.name}`}
              data-toc-skip
            >
              {props.item.title}
            </h2>
            <Show when={props.item.viewport === "desktop"}>
              <span class="desktop-badge">Desktop</span>
            </Show>
          </div>
          <p class="template-summary">{props.item.description}</p>
        </div>
        <div class="template-actions">
          <CopyButton
            text={() => installPrompt(props.item.name, location.origin, framework(), tokenSystem())}
            ariaLabel="Copy prompt"
            size="icon"
            icon={<SparkIcon />}
            variant="ghost"
          />
          <button
            ref={expandButton}
            type="button"
            class="template-action template-expand"
            title="Expand full page"
            aria-label={`Expand ${props.item.title} full page`}
            aria-expanded={expanded() ? "true" : "false"}
            onClick={() => {
              locate(null)
              setExpanded(true)
            }}
          >
            <ExpandIcon />
            <span>Full page</span>
          </button>
          <a
            class="template-action template-open"
            title="Open page"
            href={itemHref(props.item)}
            aria-label={`Open page for ${props.item.title}`}
            onPointerEnter={() => prefetchComponent(props.item.name)}
            onFocus={() => prefetchComponent(props.item.name)}
          >
            <span>Docs</span>
            <ArrowIcon />
          </a>
        </div>
      </header>
      <div class="template-body">
        <div class="template-stage" data-sodium-block ref={stage}>
          <For each={[props.item]}>
            {(current) => (
              <Errored
                fallback={(_, retry) => (
                  <button class="load-error-retry" type="button" data-agent-hidden onClick={() => retry()}>
                    Retry preview
                  </button>
                )}
              >
                <FullPageStage expanded={expanded()} item={current} onClose={closeExpanded}>
                  <DesktopPreview viewport={current.viewport}>
                    <TemplateViewport expanded={expanded()}>
                      <Loading
                        fallback={<div class="template-pending skeleton" data-agent-hidden data-preview-loading />}
                      >
                        <Dynamic component={previewDemos[current.name]} headingLevel={3} />
                      </Loading>
                    </TemplateViewport>
                  </DesktopPreview>
                </FullPageStage>
              </Errored>
            )}
          </For>
          <div class="template-marks" aria-hidden="true" data-agent-hidden>
            <For each={marks()}>
              {(mark) => (
                <span
                  class="template-mark"
                  style={{
                    width: `${mark.w}px`,
                    height: `${mark.h}px`,
                    transform: `translate(${mark.x}px, ${mark.y}px)`,
                  }}
                >
                  <span>{mark.label}</span>
                </span>
              )}
            </For>
          </div>
        </div>
        <nav
          class="template-anatomy"
          aria-label={`Built from, ${props.item.title}`}
          data-agent-hidden
          ref={anatomy}
          onPointerLeave={() => locate(null)}
        >
          <span class="nav-indicator template-anatomy-indicator" ref={glide} aria-hidden="true" />
          <span class="template-anatomy-label">
            Built from <span>{parts().length}</span>
          </span>
          <ul class="template-parts">
            <For each={visibleParts()}>
              {(part) => (
                <li>
                  <a
                    href={itemHref(part)}
                    onPointerEnter={() => enter(part)}
                    onFocus={() => enter(part)}
                    onBlur={() => locate(null)}
                  >
                    <span>{part.title}</span>
                  </a>
                </li>
              )}
            </For>
            <Show when={parts().length > COLLAPSED_PARTS}>
              <li>
                <button
                  type="button"
                  class="template-parts-more"
                  aria-expanded={showAllParts() ? "true" : "false"}
                  onClick={() => setShowAllParts((open) => !open)}
                >
                  {showAllParts() ? "Show fewer" : `+${hiddenCount()} more`}
                </button>
              </li>
            </Show>
          </ul>
        </nav>
      </div>
    </section>
  )
}

const covers = itemPictures(TEMPLATES, ["event-landing", "product-landing", "saas-landing", "portfolio"])

function Templates() {
  const [selected, setSelected] = createSignal(templateFromHash() ?? TEMPLATES[0]!.name)
  const active = createMemo(() => TEMPLATES.find((item) => item.name === selected()) ?? TEMPLATES[0]!)
  let tablist: HTMLDivElement | undefined

  onSettled(() => {
    const sync = () => {
      const name = templateFromHash()
      if (name) setSelected(name)
    }
    window.addEventListener("hashchange", sync)
    return () => window.removeEventListener("hashchange", sync)
  })

  const choose = (name: string) => {
    setSelected(name)
    if (typeof history !== "undefined") {
      history.replaceState(null, "", `${location.pathname}#${name}`)
    }
  }

  const onTabKeyDown = (event: KeyboardEvent, index: number) => {
    let next = -1
    if (event.key === "ArrowRight") next = (index + 1) % TEMPLATES.length
    else if (event.key === "ArrowLeft") next = (index - 1 + TEMPLATES.length) % TEMPLATES.length
    else if (event.key === "Home") next = 0
    else if (event.key === "End") next = TEMPLATES.length - 1
    if (next < 0) return
    event.preventDefault()
    const item = TEMPLATES[next]!
    choose(item.name)
    tablist?.querySelector<HTMLButtonElement>(`#tab-${item.name}`)?.focus()
  }

  return (
    <article class="showcase templates-showcase">
      <LibraryTypes />
      <ShowcaseHead title="Templates" count={TEMPLATES.length} pictures={covers} />
      <div class="template-tabs" role="tablist" aria-label="Templates" data-agent-hidden ref={tablist}>
        <For each={TEMPLATES}>
          {(item, index) => {
            const isSelected = () => active().name === item.name
            return (
              <button
                id={`tab-${item.name}`}
                type="button"
                role="tab"
                class="template-tab"
                aria-selected={isSelected() ? "true" : "false"}
                aria-controls={`panel-${item.name}`}
                tabindex={isSelected() ? 0 : -1}
                onPointerEnter={() => prefetchComponent(item.name)}
                onFocus={() => prefetchComponent(item.name)}
                onClick={() => choose(item.name)}
                onKeyDown={(event) => onTabKeyDown(event, index())}
              >
                <span>{item.title}</span>
              </button>
            )
          }}
        </For>
      </div>
      <div class="templates">
        <TemplatePanel item={active()} />
      </div>
    </article>
  )
}

export { Templates }
