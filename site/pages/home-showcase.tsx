import "./showcase.css"
import { itemHref } from "../lib/catalog.ts"
import "./home-showcase.css"
import { createSignal, createEffect, createMemo, Errored, For, lazy, Loading, onSettled, Show, untrack } from "solid-js"
import type { JSX } from "@solidjs/web"
import { Dynamic } from "@solidjs/web"
import { getItem, type RegistryItem } from "../lib/catalog.ts"
import { COMPONENT_FAMILIES, familyItems, familyOf, CATALOG_COMPONENTS } from "../lib/discovery"
import { prefetchComponent } from "../lib/prefetch"
import { ArrowIcon, ClearIcon, CodeIcon, SearchIcon } from "../lib/icons"
import { framework } from "../lib/framework"
import { usePageCommands } from "../lib/commands"
import { joinJourney } from "../lib/journey"
import { mountTurn } from "../lib/mount-nearby"
import { clamp } from "../lib/scene"

type ExamplesModule = typeof import("../lib/examples")
let examplesModule: Promise<ExamplesModule> | undefined
const loadExamples = () => (examplesModule ??= import("../lib/examples"))
const lazyExamples = new Map<string, ReturnType<typeof lazy>>()

function exampleComponent(name: string) {
  let component = lazyExamples.get(name)
  if (!component) {
    component = lazy(async () => {
      const { loadPreviewDemo } = await loadExamples()
      const Demo = await loadPreviewDemo(name)
      if (!Demo) throw new Error(`Missing example ${name}`)
      return { default: Demo }
    })
    lazyExamples.set(name, component)
  }
  return component
}

export async function preloadExample(item: RegistryItem): Promise<void> {
  const { previewDemos } = await loadExamples()
  await previewDemos[item.name]?.preload()
}

export function LiveExample(props: { item: RegistryItem; block?: boolean }) {
  return (
    <Errored
      fallback={() => (
        <div class="home-demo-unavailable">
          <span>Preview unavailable</span>
          <a href={itemHref(props.item)}>
            Open docs <ArrowIcon />
          </a>
        </div>
      )}
    >
      <Loading fallback={<DemoSkeleton block={props.block} />}>
        <Dynamic component={exampleComponent(props.item.name)} />
      </Loading>
    </Errored>
  )
}

export function DemoSkeleton(props: { block?: boolean }) {
  return (
    <div
      class="home-demo-skeleton"
      data-block={props.block ? "" : undefined}
      aria-label="Loading preview"
      role="status"
    >
      <div />
      <div />
      <div />
      <div />
    </div>
  )
}

export function FitPreview(props: { block?: boolean; item?: string; layoutWidth?: number; children: JSX.Element }) {
  let frame!: HTMLDivElement
  let natural!: HTMLDivElement
  let chassis!: HTMLDivElement
  onSettled(() => {
    let lastSize = ""
    let measuredChild: Element | null = null
    const stableItems = new Set([
      "image-compare",
      "product-configurator",
      "execution-inspector",
      "morph-card",
      "connection-beam",
      "media-queue",
      "activity-heatmap",
      ...FEATURED,
    ])
    const measure = () => {
      const availableW = Math.max(1, frame.clientWidth - 16)
      const availableH = Math.max(1, frame.clientHeight - 16)
      const child = natural.firstElementChild
      const size = `${availableW}x${availableH}`
      const stable = stableItems.has(frame.dataset.item ?? "")
      if (stable && frame.clientWidth >= 500 && child === measuredChild && lastSize === size) return
      lastSize = size
      measuredChild = child
      const zoom = Number(getComputedStyle(natural).zoom) || 1
      const block = frame.dataset.block !== undefined
      const item = frame.dataset.item
      const compact = availableW < 500
      const blockLayouts: Record<string, number> = {
        "product-configurator": compact ? availableW : 896,
        "media-queue": compact ? 420 : Math.max(600, Math.min(900, availableW)),
        "execution-inspector": compact ? 480 : 900,
        "image-compare": Math.min(840, availableW),
        "morph-card": compact ? 440 : 600,
        "connection-beam": compact ? 400 : Math.max(600, Math.min(704, availableW)),
        "activity-heatmap": compact ? 520 : 768,
      }
      const layoutW =
        (Number(frame.dataset.layoutWidth) || undefined) ??
        (block
          ? (blockLayouts[item ?? ""] ?? Math.max(600, Math.min(900, availableW)))
          : Math.max(264, Math.min(712, availableW / zoom)))
      const width = `${layoutW}px`
      if (natural.style.width !== width) natural.style.width = width
      const naturalW = Math.max(1, natural.offsetWidth, natural.scrollWidth) * zoom
      const extraH = frame.dataset.item === "tag-input" ? 64 : 0
      const naturalH = (Math.max(1, natural.offsetHeight, natural.scrollHeight) + extraH) * zoom
      const scale = Math.min(1, availableW / naturalW, availableH / naturalH)
      chassis.style.setProperty("--fit-natural-w", `${naturalW}px`)
      chassis.style.setProperty("--fit-natural-h", `${naturalH}px`)
      chassis.style.setProperty("--fit-scale", String(scale))
      frame.dataset.fitReady = ""
    }
    const observer = new ResizeObserver(measure)
    observer.observe(frame)
    observer.observe(natural)
    return () => observer.disconnect()
  })
  return (
    <div
      class="home-fit-frame"
      ref={frame}
      data-block={props.block ? "" : undefined}
      data-item={props.item}
      data-layout-width={props.layoutWidth}
    >
      <div class="home-fit-chassis" ref={chassis}>
        <div class="home-fit-transform">
          <div class="home-fit-natural" ref={natural}>
            {props.children}
          </div>
        </div>
      </div>
    </div>
  )
}

export function usePreviewVisibility(root: () => HTMLElement | undefined) {
  const [near, setNear] = createSignal(false)
  const [visible, setVisible] = createSignal(false)
  const [autoplay, setAutoplay] = createSignal(false)
  onSettled(() => {
    const el = root()
    if (!el) return
    const motion = matchMedia("(prefers-reduced-motion: reduce)")
    let approaching = false
    let inView = false
    const sync = () => {
      setNear(approaching && !document.hidden)
      setVisible(inView && !document.hidden)
      setAutoplay(inView && !document.hidden && !motion.matches)
    }
    const preload = new IntersectionObserver(
      (entries) => {
        approaching = entries.at(-1)!.isIntersecting
        sync()
      },
      { rootMargin: "100% 0px" },
    )
    const observe = new IntersectionObserver(
      (entries) => {
        inView = entries.at(-1)!.isIntersecting
        sync()
      },
      { threshold: 0.15 },
    )
    motion.addEventListener("change", sync)
    preload.observe(el)
    observe.observe(el)
    document.addEventListener("visibilitychange", sync)
    return () => {
      motion.removeEventListener("change", sync)
      preload.disconnect()
      observe.disconnect()
      document.removeEventListener("visibilitychange", sync)
    }
  })
  return { near, visible, autoplay }
}

const HomeCode = lazy(() => import("./home-code"))
const FEATURED = ["easing-editor", "line-chart", "context-usage-meter", "glyph-editor", "calendar", "tag-input"]
const GROUPS = COMPONENT_FAMILIES.map((family) => ({ family, items: familyItems(family) }))
const ITEMS = GROUPS.flatMap((group) => group.items)
type Scene = { item: RegistryItem; id: number }

export function HomeShowcase() {
  let root!: HTMLElement
  let search!: HTMLInputElement
  let list!: HTMLDivElement
  let selector!: HTMLSpanElement
  const { near, visible, autoplay } = usePreviewVisibility(() => root)
  const [mounted, setMounted] = createSignal(false)
  const [query, setQuery] = createSignal("")
  const [scene, setScene] = createSignal<Scene>({ item: getItem(FEATURED[0])!, id: 0 })
  const [opened, setOpened] = createSignal(false)
  const [touched, setTouched] = createSignal(false)
  const [hovered, setHovered] = createSignal(false)
  const [focused, setFocused] = createSignal(false)
  let selection = 0
  let hoverTimer: ReturnType<typeof setTimeout> | undefined
  let leaveTimer: ReturnType<typeof setTimeout> | undefined
  let pointerCandidate: string | undefined
  let lastPointer = { x: -1, y: -1 }
  let scrollQuietUntil = 0
  const active = () => scene().item
  const filterItems = (value: string) => {
    const terms = value.toLowerCase().trim().split(/\s+/)
    return ITEMS.filter((item) =>
      terms.every((term) => `${item.title} ${item.name} ${familyOf(item)}`.toLowerCase().includes(term)),
    )
  }
  const matches = createMemo(() => filterItems(query()))
  const groups = createMemo(() => {
    const matched = new Set(matches())
    return GROUPS.map((g) => ({ family: g.family, items: g.items.filter((i) => matched.has(i)) })).filter(
      (g) => g.items.length,
    )
  })
  const reveal = (item: RegistryItem) => {
    requestAnimationFrame(() => {
      const el = list?.querySelector<HTMLElement>(`[data-name="${item.name}"]`)
      if (!el || !list.isConnected) return
      const parent = list.getBoundingClientRect()
      const bounds = el.getBoundingClientRect()
      if (matchMedia("(max-width: 700px)").matches) {
        if (bounds.left < parent.left || bounds.right > parent.right) list.scrollLeft += bounds.left - parent.left - 8
      } else if (bounds.top < parent.top || bounds.bottom > parent.bottom) {
        list.scrollTop = Math.ceil(list.scrollTop + bounds.top - parent.top)
        const partial = Array.from(list.querySelectorAll<HTMLElement>("[data-name]")).find((row) => {
          const rect = row.getBoundingClientRect()
          return rect.top < parent.top && rect.bottom > parent.top
        })
        if (partial) {
          const offset = Math.ceil(parent.top - partial.getBoundingClientRect().top)
          if (el.getBoundingClientRect().bottom + offset <= parent.bottom) list.scrollTop -= offset
        }
      }
    })
  }
  const select = (item: RegistryItem, user = true, scroll = false) => {
    if (user) setTouched(true)
    const intent = ++selection
    if (scroll) reveal(item)
    if (active().name === item.name) return
    const commit = () => {
      if (intent !== selection) return
      setScene((old) => ({ item, id: old.id + 1 }))
    }
    const settled = () => (user ? undefined : mountTurn(() => intent !== selection))
    void preloadExample(item).then(settled, settled).then(commit)
  }
  let journey: ReturnType<typeof joinJourney> | undefined
  const marker = () => {
    const row = list.querySelector('[aria-current="true"]')?.getBoundingClientRect()
    if (!row) return
    const box = list.getBoundingClientRect()
    return {
      x: clamp(row.left + 15, box.left, box.right),
      y: clamp(row.top + row.height / 2, box.top + 5, box.bottom - 5),
      width: 8,
    }
  }
  const moveSelector = (instant = false) => {
    if (!list || !selector) return
    const button = list.querySelector<HTMLButtonElement>('[aria-current="true"]')
    if (!button) {
      selector.style.opacity = "0"
      return
    }
    const snap = instant || selector.dataset.placed !== "true"
    if (snap) selector.style.transition = "none"
    const bounds = list.getBoundingClientRect()
    const target = button.getBoundingClientRect()
    selector.style.width = `${target.width}px`
    selector.style.height = `${target.height}px`
    selector.style.transform = `translate3d(${target.left - bounds.left + list.scrollLeft - list.clientLeft}px, ${target.top - bounds.top + list.scrollTop - list.clientTop}px, 0)`
    selector.style.opacity = "1"
    journey?.nudge()
    selector.dataset.placed = "true"
    if (snap) {
      selector.getBoundingClientRect()
      selector.style.transition = ""
    }
  }
  const cancelHover = () => {
    clearTimeout(hoverTimer)
    pointerCandidate = undefined
  }
  const hoverMove: JSX.EventHandler<HTMLDivElement, PointerEvent> = (event) => {
    if (event.pointerType !== "mouse") return
    if (leaveTimer !== undefined) {
      clearTimeout(leaveTimer)
      leaveTimer = undefined
      pointerCandidate = undefined
    }
    if (lastPointer.x === event.clientX && lastPointer.y === event.clientY) return
    lastPointer = { x: event.clientX, y: event.clientY }
    if (performance.now() < scrollQuietUntil) return
    const link = (event.target as HTMLElement).closest<HTMLElement>("[data-name]")
    const name = link?.dataset.name
    if (!name) {
      cancelHover()
      return
    }
    if (active().name === name) {
      cancelHover()
      selection++
      return
    }
    if (pointerCandidate === name) return
    cancelHover()
    pointerCandidate = name
    hoverTimer = setTimeout(() => {
      const item = getItem(name)
      if (item && pointerCandidate === name) select(item)
    }, 60)
  }
  const hoverLeave = () => {
    clearTimeout(hoverTimer)
    clearTimeout(leaveTimer)
    leaveTimer = setTimeout(() => {
      pointerCandidate = undefined
      leaveTimer = undefined
    }, 120)
  }
  const onListScroll = () => {
    scrollQuietUntil = performance.now() + 120
    cancelHover()
    moveSelector(true)
  }
  const updateQuery = (value: string) => {
    cancelHover()
    setTouched(true)
    setQuery(value)
    const found = filterItems(value)
    if (found.length && !found.includes(active())) select(found[0], true, true)
  }
  const onKeys: JSX.EventHandler<HTMLElement, KeyboardEvent> = (event) => {
    cancelHover()
    if (event.key === "Enter" && event.target === search) {
      if (!matches().length) return
      event.preventDefault()
      select(matches().find((item) => item.name === active().name) ?? matches()[0], true, true)
    } else if (
      event.key === "ArrowDown" ||
      event.key === "ArrowUp" ||
      (event.target !== search && ["ArrowLeft", "ArrowRight"].includes(event.key))
    ) {
      const found = matches()
      if (!found.length) return
      event.preventDefault()
      const step = ["ArrowDown", "ArrowRight"].includes(event.key) ? 1 : -1
      const index = found.indexOf(active())
      const item = found[(index + step + found.length) % found.length]
      select(item, true, true)
      if (event.target !== search) {
        list.querySelector<HTMLElement>(`[data-name="${item.name}"]`)?.focus({ preventScroll: true })
      }
    } else if (event.key === "Escape" && query()) {
      updateQuery("")
      search.focus()
    }
  }

  usePageCommands(() =>
    visible()
      ? [
          {
            id: "home-component-search",
            label: "Search components",
            detail: "Filter the live component workbench",
            key: "/",
            run: () => {
              setTouched(true)
              search.focus()
            },
          },
        ]
      : [],
  )

  onSettled(() => {
    journey = joinJourney(root, { locate: marker })
    const follow = () => journey?.nudge()
    list.addEventListener("scroll", follow, { passive: true })
    const observer = new ResizeObserver(() => moveSelector(true))
    observer.observe(list)
    moveSelector(true)
    void document.fonts.ready.then(() => {
      if (list.isConnected) moveSelector(true)
    })
    return () => {
      journey?.leave()
      list.removeEventListener("scroll", follow)
      observer.disconnect()
      selection++
      clearTimeout(hoverTimer)
      clearTimeout(leaveTimer)
    }
  })
  createEffect(
    () => autoplay() && !touched() && !hovered() && !focused(),
    (playing) => {
      if (!playing) return
      const timer = setInterval(() => {
        const index = FEATURED.indexOf(active().name)
        select(getItem(FEATURED[(index + 1) % FEATURED.length])!, false, true)
      }, 6500)
      return () => clearInterval(timer)
    },
  )
  createEffect(
    () => ({ scene: scene(), query: query() }),
    () => {
      const frame = requestAnimationFrame(() => moveSelector())
      return () => cancelAnimationFrame(frame)
    },
  )
  createEffect(near, (isNear) => {
    if (!isNear) return
    let live = true
    const wait = () => mountTurn(() => !live || visible())
    void preloadExample(untrack(active))
      .then(wait, wait)
      .then(() => {
        if (live) setMounted(true)
      })
    return () => {
      live = false
      setMounted(false)
    }
  })
  createEffect(
    () => ({ isNear: near(), item: active() }),
    ({ isNear, item }) => {
      if (isNear) reveal(item)
    },
  )
  return (
    <section
      class="home-band home-showcase"
      ref={root}
      aria-labelledby="showcase-title"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onPointerDown={() => setTouched(true)}
      onKeyDown={() => setTouched(true)}
      onFocusIn={() => setFocused(true)}
      onFocusOut={(event) => setFocused(root.contains(event.relatedTarget as Node | null))}
    >
      <div class="home-workbench-inner home-band-inner">
        <header class="home-heading" data-agent-hidden>
          <h2 id="showcase-title">Live components</h2>
          <a class="home-link" href="/components">
            View all {CATALOG_COMPONENTS.length} <ArrowIcon />
          </a>
        </header>
        <div class="workbench">
          <div class="workbench-index" data-agent-hidden>
            <div class="workbench-search">
              <SearchIcon />
              <input
                ref={search}
                type="search"
                aria-label="Search components"
                placeholder={`Search ${CATALOG_COMPONENTS.length} components`}
                value={query()}
                onInput={(event) => updateQuery(event.currentTarget.value)}
                onKeyDown={onKeys}
                aria-controls="workbench-results"
              />
              <Show when={query()} fallback={<kbd aria-hidden="true">/</kbd>}>
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    updateQuery("")
                    search.focus()
                  }}
                >
                  <ClearIcon />
                </button>
              </Show>
            </div>
            <div
              class="workbench-list"
              id="workbench-results"
              ref={list}
              onKeyDown={onKeys}
              onPointerMove={hoverMove}
              onPointerLeave={hoverLeave}
              onScroll={onListScroll}
              onWheel={() => setTouched(true)}
            >
              <span class="workbench-selector" ref={selector} aria-hidden="true" />
              <For each={groups()}>
                {(group) => (
                  <div class="workbench-group">
                    <h3>{group.family}</h3>
                    <For each={group.items}>
                      {(item) => (
                        <button
                          type="button"
                          data-name={item.name}
                          aria-current={active().name === item.name ? "true" : undefined}
                          aria-pressed={active().name === item.name ? "true" : "false"}
                          tabindex={active().name === item.name ? 0 : -1}
                          onFocus={() => select(item)}
                          onClick={() => select(item)}
                        >
                          {item.title}
                        </button>
                      )}
                    </For>
                  </div>
                )}
              </For>
              <Show when={!matches().length}>
                <div class="workbench-empty">
                  <strong>No matching components</strong>
                  <span>Try searching for</span>
                  <For each={["Button", "Input", "Menu"]}>
                    {(term) => <button onClick={() => updateQuery(term)}>{term}</button>}
                  </For>
                </div>
              </Show>
            </div>
          </div>
          <div class="workbench-stage">
            <div class="workbench-stage-head" data-agent-hidden>
              <h3>{active().title}</h3>
              <a href={itemHref(active())} onPointerEnter={() => prefetchComponent(active().name)}>
                Open docs <ArrowIcon />
              </a>
            </div>
            <div class="workbench-viewport stage-demo">
              <Show when={mounted()} fallback={<DemoSkeleton />}>
                <For each={[scene()]}>
                  {(entry) => (
                    <div class="workbench-preview">
                      <FitPreview item={entry.item.name}>
                        <LiveExample item={entry.item} />
                      </FitPreview>
                    </div>
                  )}
                </For>
              </Show>
            </div>
            <div class="workbench-code" data-agent-hidden data-open={opened() ? "" : undefined}>
              <div class="workbench-code-bar">
                <button
                  type="button"
                  aria-expanded={opened() ? "true" : "false"}
                  aria-controls="workbench-code-panel"
                  onClick={() => setOpened(!opened())}
                >
                  <CodeIcon /> {opened() ? "Hide code" : "View code"}
                </button>
                <span>{framework() === "solid" ? "Solid" : "React"}</span>
              </div>
              <Show when={opened()}>
                <div class="workbench-code-panel" id="workbench-code-panel">
                  <Errored
                    fallback={(_, retry) => (
                      <button type="button" onClick={() => retry()}>
                        Retry code
                      </button>
                    )}
                  >
                    <Loading fallback={<div class="skeleton" aria-busy="true" />}>
                      <HomeCode name={active().name} />
                    </Loading>
                  </Errored>
                  <a class="workbench-code-docs" href={itemHref(active())}>
                    Open docs <ArrowIcon />
                  </a>
                </div>
              </Show>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
