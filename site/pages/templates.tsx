import { SaveExample } from "../lib/saved-examples"
import { createSignal, Errored, For, Loading, onSettled, Show } from "solid-js"
import { Dynamic } from "@solidjs/web"
import { installPrompt } from "../lib/catalog.ts"
import { registry, type RegistryItem } from "../lib/catalog.ts"
import { itemHref, TEMPLATES } from "../lib/discovery"
import { prefetchComponent } from "../lib/prefetch"
import { previewDemos } from "../lib/examples"
import { mountNearby } from "../lib/mount-nearby"
import { CopyButton, SparkIcon } from "../lib/copy"
import { framework } from "../lib/framework"
import { tokenSystem } from "../lib/token-system"
import { ArrowIcon } from "../lib/icons"
import { prefersReducedMotion, useGlide } from "../lib/motion"
import { ShowcaseHead } from "./showcase-head"
import "./showcase.css"
import "./templates.css"

const LAYERS = [
  ["block", "Blocks"],
  ["component", "Components"],
  ["primitive", "Primitives"],
] as const

const LOCATE_DELAY = 160

type Mark = { x: number; y: number; w: number; h: number; label: string }

const MARK_GAP = 6

function scrollerOf(el: HTMLElement, stage: HTMLElement) {
  for (let node = el.parentElement; node && node !== stage; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node)
    if ((overflowY === "auto" || overflowY === "scroll") && node.scrollHeight > node.clientHeight) return node
  }
  return null
}

function Template(props: { item: RegistryItem }) {
  const parts = () =>
    props.item.registryDependencies.flatMap((name) => registry.filter((item) => item.name === name && item.layer))
  const [marks, setMarks] = createSignal<Mark[]>([])
  let stage: HTMLDivElement | undefined
  const { mounted, mount } = mountNearby(() => stage)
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
      const top = area.scrollTop + rect.top - view.top - Math.min(128, view.height / 4)
      area.scrollTo({
        top: Math.max(0, top),
        behavior: prefersReducedMotion() ? "instant" : "smooth",
      })
    }, LOCATE_DELAY)
  }

  onSettled(() => {
    const resize = new ResizeObserver(measure)
    if (stage) resize.observe(stage)
    return () => {
      clearTimeout(timer)
      resize.disconnect()
      follow(null)
    }
  })

  const enter = (item: RegistryItem) => {
    mount()
    if (item.layer !== "primitive") prefetchComponent(item.name)
    locate(item)
  }

  function AnatomyLinks() {
    return (
      <>
        <For each={LAYERS}>
          {([layer, label]) => (
            <Show when={parts().some((part) => part.layer === layer)}>
              <div class="template-layer">
                <span class="template-layer-label">{label}</span>
                <ul>
                  <For each={parts().filter((part) => part.layer === layer)}>
                    {(part) => (
                      <li>
                        <a
                          href={itemHref(part)}
                          onPointerEnter={() => enter(part)}
                          onFocus={() => enter(part)}
                          onBlur={() => locate(null)}
                        >
                          <span>{part.title}</span>
                          <ArrowIcon />
                        </a>
                      </li>
                    )}
                  </For>
                </ul>
              </div>
            </Show>
          )}
        </For>
      </>
    )
  }

  return (
    <section class="template" aria-labelledby={`template-${props.item.name}`}>
      <header class="template-head" data-agent-hidden>
        <h2 class="template-title" id={`template-${props.item.name}`} data-toc-skip>
          {props.item.title}
        </h2>
        <p class="template-desc">{props.item.description}</p>
        <div class="template-actions">
          <SaveExample id={props.item.name} />
          <CopyButton
            text={() => installPrompt(props.item.name, location.origin, framework(), tokenSystem())}
            label="Copy prompt"
            icon={<SparkIcon />}
            variant="outline"
          />
          <a
            class="template-open"
            href={itemHref(props.item)}
            aria-label={`Open page for ${props.item.title}`}
            onPointerEnter={() => prefetchComponent(props.item.name)}
            onFocus={() => prefetchComponent(props.item.name)}
          >
            Open page <ArrowIcon />
          </a>
        </div>
      </header>
      <div class="template-body">
        <details class="template-mobile-anatomy" data-agent-hidden>
          <summary>
            Built from <span>{parts().length} parts</span>
          </summary>
          <nav aria-label={`Built from, ${props.item.title}`}>
            <AnatomyLinks />
          </nav>
        </details>
        <div class="template-stage" data-sodium-block ref={stage}>
          <Show when={mounted()} fallback={<div class="template-pending" data-agent-hidden />}>
            <Errored
              fallback={(_, retry) => (
                <button class="load-error-retry" type="button" data-agent-hidden onClick={() => retry()}>
                  Retry preview
                </button>
              )}
            >
              <Loading fallback={<div class="template-pending skeleton" data-agent-hidden data-preview-loading />}>
                <Dynamic component={previewDemos[props.item.name]} headingLevel={3} />
              </Loading>
            </Errored>
          </Show>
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
          <h3 class="template-anatomy-title">Built from</h3>
          <AnatomyLinks />
        </nav>
      </div>
    </section>
  )
}

function Templates() {
  return (
    <article class="showcase templates-showcase">
      <ShowcaseHead title="Templates" count={TEMPLATES.length}>
        {TEMPLATES.length === 1 ? "A complete page" : `${TEMPLATES.length} complete pages`} for React and SolidJS,
        composed from Sodium blocks. A template owns the page layout and the state its blocks share; each block still
        works on its own.
      </ShowcaseHead>
      <div class="templates">
        <For each={TEMPLATES}>{(item) => <Template item={item} />}</For>
      </div>
    </article>
  )
}

export { Templates }
