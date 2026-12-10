import "./home-showcase.css"
import { createSignal, createEffect, createMemo, Errored, For, lazy, Loading, onSettled, Show } from "solid-js"
import type { JSX } from "@solidjs/web"
import { Dynamic } from "@solidjs/web"
import { getItem, usageFor, type RegistryItem } from "@registry/registry"
import { COMPONENT_FAMILIES, familyItems, familyOf, CATALOG_COMPONENTS } from "../lib/discovery"
import { prefetchComponent } from "../lib/docs-cache"
import { ArrowIcon, ClearIcon, CodeIcon, SearchIcon } from "../lib/icons"
import { CheckIcon, CopyIcon } from "../lib/copy"
import { copyText } from "../lib/clipboard"
import { framework, FrameworkSwitch } from "../lib/framework"
import { modLabel } from "../lib/keys"
import { prefersReducedMotion } from "../lib/motion"
import { navigate } from "../router"
import { selectHomeText } from "../lib/home-feel"
import { usePageCommands } from "../lib/commands"

const exampleModules = import.meta.glob<{ Example: () => JSX.Element }>("../../sodium/registry/solid/examples/*.tsx")
const examples = Object.fromEntries(
  Object.entries(exampleModules).map(([path, load]) => [
    path.split("/").at(-1)!.replace(".tsx", ""),
    lazy(() => load().then((mod) => ({ default: mod.Example }))),
  ]),
)

export function LiveExample(props: { item: RegistryItem; block?: boolean }) {
  return (
    <Errored
      fallback={() => (
        <div class="home-demo-unavailable">
          <span>Preview unavailable</span>
          <a href={`/${props.block ? "blocks" : "components"}/${props.item.name}`}>
            Open docs <ArrowIcon />
          </a>
        </div>
      )}
    >
      <Loading fallback={<DemoSkeleton block={props.block} />}>
        <Show
          when={examples[props.item.name]}
          fallback={
            <div class="home-demo-unavailable">
              <a href={`/${props.block ? "blocks" : "components"}/${props.item.name}`}>
                Open docs <ArrowIcon />
              </a>
            </div>
          }
        >
          <Dynamic component={examples[props.item.name]} />
        </Show>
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

/**
 * Measure the demo's untransformed layout, then fit the complete surface into
 * the available well. A sized, centered chassis prevents the natural box from
 * creating a second scroll area. Pointer hit-testing follows the transform.
 */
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
      "diff-review",
      "reorder-list",
      "password-strength",
      "tag-input",
      "plan",
      "context-usage-meter",
    ])
    const measure = () => {
      const availableW = Math.max(1, frame.clientWidth - 16)
      const availableH = Math.max(1, frame.clientHeight - 16)
      const child = natural.firstElementChild
      const size = `${availableW}x${availableH}`
      const stable = stableItems.has(frame.dataset.item ?? "")
      if (stable && child === measuredChild && lastSize === size) return
      lastSize = size
      measuredChild = child
      const zoom = Number(getComputedStyle(natural).zoom) || 1
      const block = frame.dataset.block !== undefined
      // Blocks retain a desktop application layout even in the narrow carousel.
      // Components receive the largest useful natural width without clipping.
      const item = frame.dataset.item
      const compact = availableW < 500
      const blockLayouts: Record<string, number> = {
        "product-configurator": compact ? 720 : 896,
        "media-queue": compact ? 420 : Math.max(600, Math.min(900, availableW)),
        "execution-inspector": compact ? 480 : 900,
        "image-compare": Math.max(360, Math.min(840, availableW)),
        "morph-card": compact ? 440 : 600,
        "connection-beam": compact ? 400 : Math.max(600, Math.min(704, availableW)),
        "activity-heatmap": compact ? 520 : 768,
      }
      const layoutW =
        (Number(frame.dataset.layoutWidth) || undefined) ??
        (block
          ? (blockLayouts[item ?? ""] ?? Math.max(600, Math.min(900, availableW)))
          : item === "diff-review"
            ? 544
            : Math.max(264, Math.min(712, availableW / zoom)))
      const width = `${layoutW}px`
      if (natural.style.width !== width) natural.style.width = width
      const naturalW = Math.max(1, natural.offsetWidth, natural.scrollWidth) * zoom
      // Tag input can wrap to several rows; reserve room at mount instead of shrinking on each keystroke.
      const extraH = frame.dataset.item === "tag-input" ? 64 : 0
      const naturalH = (Math.max(1, natural.offsetHeight, natural.scrollHeight) + extraH) * zoom
      const scale = Math.min(1, availableW / naturalW, availableH / naturalH)
      chassis.style.setProperty("--fit-natural-w", `${naturalW}px`)
      chassis.style.setProperty("--fit-natural-h", `${naturalH}px`)
      chassis.style.setProperty("--fit-w", `${naturalW * scale}px`)
      chassis.style.setProperty("--fit-h", `${naturalH * scale}px`)
      chassis.style.setProperty("--fit-scale", String(scale))
      frame.dataset.fitReady = ""
    }
    const observer = new ResizeObserver(measure)
    observer.observe(frame)
    observer.observe(natural)
    measure()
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

/** Keep heavy, animated examples out of the tree until the section approaches the viewport. */
export function usePreviewVisibility(root: () => HTMLElement | undefined) {
  const [near, setNear] = createSignal(false)
  const [visible, setVisible] = createSignal(false)
  onSettled(() => {
    const el = root()
    if (!el) return
    let approaching = false
    let inView = false
    const sync = () => {
      setNear(approaching && !document.hidden)
      setVisible(inView && !document.hidden)
    }
    const preload = new IntersectionObserver(
      ([entry]) => {
        approaching = entry.isIntersecting
        sync()
      },
      { rootMargin: "160px" },
    )
    const observe = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting
        sync()
      },
      { threshold: 0.15 },
    )
    preload.observe(el)
    observe.observe(el)
    document.addEventListener("visibilitychange", sync)
    return () => {
      preload.disconnect()
      observe.disconnect()
      document.removeEventListener("visibilitychange", sync)
    }
  })
  return { near, visible }
}

const FEATURED = ["diff-review", "reorder-list", "password-strength", "tag-input", "plan", "context-usage-meter"]
const GROUPS = COMPONENT_FAMILIES.map((family) => ({ family, items: familyItems(family) }))
const ITEMS = GROUPS.flatMap((group) => group.items)
type Scene = { item: RegistryItem; id: number }

export function HomeShowcase() {
  let root!: HTMLElement
  let search!: HTMLInputElement
  let list!: HTMLDivElement
  let codeEl!: HTMLPreElement
  const { near, visible } = usePreviewVisibility(() => root)
  const [query, setQuery] = createSignal("")
  const [scene, setScene] = createSignal<Scene>({ item: getItem(FEATURED[0])!, id: 0 })
  const [previous, setPrevious] = createSignal<Scene>()
  const [opened, setOpened] = createSignal(false)
  const [touched, setTouched] = createSignal(false)
  const [hovered, setHovered] = createSignal(false)
  const [focused, setFocused] = createSignal(false)
  const [reduced, setReduced] = createSignal(prefersReducedMotion())
  const [status, setStatus] = createSignal<"idle" | "copied" | "failed">("idle")
  let finish: ReturnType<typeof setTimeout> | undefined
  let copyTimer: ReturnType<typeof setTimeout> | undefined
  let attempt = 0
  let previewTap = false
  let hoverTimer: ReturnType<typeof setTimeout> | undefined
  let leaveTimer: ReturnType<typeof setTimeout> | undefined
  let pointerCandidate: string | undefined
  let lastPointer = { x: -1, y: -1 }
  let scrollQuietUntil = 0
  const active = () => scene().item
  const snippet = () => usageFor(active(), framework()) ?? ""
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
    // Scroll the index itself, never the page or stage.
    requestAnimationFrame(() => {
      const el = list?.querySelector<HTMLElement>(`[data-name="${item.name}"]`)
      if (!el || !list.isConnected) return
      const parent = list.getBoundingClientRect()
      const bounds = el.getBoundingClientRect()
      if (matchMedia("(max-width: 700px)").matches) {
        if (bounds.left < parent.left || bounds.right > parent.right) list.scrollLeft += bounds.left - parent.left - 8
      } else if (bounds.top < parent.top || bounds.bottom > parent.bottom) {
        list.scrollTop = Math.ceil(list.scrollTop + bounds.top - parent.top)
        // Near the end of the list, the desired scroll position can be
        // clamped. Keep the first row whole when the selection still fits.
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
    if (scroll) reveal(item)
    if (active().name === item.name) return
    attempt++
    setStatus("idle")
    clearTimeout(finish)
    const old = scene()
    setPrevious(prefersReducedMotion() || !near() ? undefined : old)
    setScene({ item, id: old.id + 1 })
    finish = setTimeout(() => setPrevious(undefined), 560)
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
      // The gap retains the displayed selection, not a pending hover switch.
      cancelHover()
      return
    }
    if (active().name === name) {
      cancelHover()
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
  }
  const updateQuery = (value: string) => {
    cancelHover()
    setTouched(true)
    setQuery(value)
    const found = filterItems(value)
    if (found.length && !found.includes(active())) select(found[0], true, true)
  }
  const openDocs = (item: RegistryItem) => navigate(`/components/${item.name}`)
  const onKeys: JSX.EventHandler<HTMLElement, KeyboardEvent> = (event) => {
    cancelHover()
    if (event.key === "Enter") {
      if (!matches().length) return
      event.preventDefault()
      openDocs(active())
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
    const media = matchMedia("(prefers-reduced-motion: reduce)")
    const sync = () => setReduced(media.matches)
    media.addEventListener("change", sync)
    return () => {
      media.removeEventListener("change", sync)
      clearTimeout(finish)
      clearTimeout(hoverTimer)
      clearTimeout(leaveTimer)
      clearTimeout(copyTimer)
      attempt++
    }
  })
  createEffect(
    () => visible() && !touched() && !hovered() && !focused() && !reduced(),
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
    () => ({ isNear: near(), item: active() }),
    ({ isNear, item }) => {
      if (isNear) reveal(item)
    },
  )
  createEffect(framework, () => {
    attempt++
    setStatus("idle")
    clearTimeout(copyTimer)
  })
  const copy = () => {
    const token = ++attempt
    setStatus("copied")
    clearTimeout(copyTimer)
    void copyText(snippet()).then((ok) => {
      if (attempt !== token) return
      if (!ok) {
        setStatus("failed")
        selectHomeText(codeEl)
      } else
        copyTimer = setTimeout(() => {
          if (attempt === token) setStatus("idle")
        }, 1500)
    })
  }
  const scenes = () => (previous() ? [previous()!, scene()] : [scene()])
  return (
    <section
      class="home-band home-showcase"
      data-tone="light"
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
        <header class="workbench-heading" data-agent-hidden>
          <h2 id="showcase-title">Components</h2>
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
              <For each={groups()}>
                {(group) => (
                  <div class="workbench-group">
                    <h3>{group.family}</h3>
                    <For each={group.items}>
                      {(item) => (
                        <a
                          href={`/components/${item.name}`}
                          data-name={item.name}
                          aria-current={active().name === item.name ? "true" : undefined}
                          tabindex={active().name === item.name ? 0 : -1}
                          onPointerDown={(event) => {
                            previewTap = event.pointerType === "touch" && active().name !== item.name
                          }}
                          onFocus={() => select(item)}
                          onClick={(event) => {
                            if (previewTap) {
                              event.preventDefault()
                              select(item)
                            }
                            previewTap = false
                          }}
                        >
                          {item.title}
                          <span aria-hidden="true">
                            <ArrowIcon />
                          </span>
                        </a>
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
              <a href={`/components/${active().name}`} onPointerEnter={() => prefetchComponent(active().name)}>
                Open docs <ArrowIcon />
              </a>
            </div>
            <div class="workbench-viewport stage-demo">
              <Show when={near()} fallback={<DemoSkeleton />}>
                <For each={scenes()}>
                  {(entry) => (
                    <div
                      class="workbench-preview"
                      data-exit={entry.id !== scene().id ? "" : undefined}
                      data-initial={entry.id === 0 ? "" : undefined}
                      inert={entry.id !== scene().id}
                      data-agent-hidden={entry.id !== scene().id ? "" : undefined}
                    >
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
                  <div class="workbench-code-tools">
                    <FrameworkSwitch />
                    <button type="button" onClick={copy}>
                      {status() === "copied" ? <CheckIcon /> : <CopyIcon />}
                      {status() === "copied" ? "Copied" : status() === "failed" ? `Press ${modLabel}C` : "Copy"}
                    </button>
                    <span role="status" class="sr-only">
                      {status() === "copied" ? "Code copied" : status() === "failed" ? "Code selected for copying" : ""}
                    </span>
                  </div>
                  <pre tabindex={0} ref={codeEl}>
                    {snippet()}
                  </pre>
                  <a class="workbench-code-docs" href={`/components/${active().name}`}>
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
