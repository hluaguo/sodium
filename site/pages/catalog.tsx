import { createMemo, createSignal, For, Loading, onSettled, Show } from "solid-js"
import { Dynamic } from "@solidjs/web"
import { type RegistryItem } from "@registry/registry"
import { COMPONENT_FAMILIES, familyItems } from "../lib/discovery"
import { parseSteps, runSteps, type AgentMark } from "../lib/agent-run"
import { prefetchComponent } from "../lib/docs-cache"
import { ArrowIcon, ClearIcon, FilterIcon, MarkIcon, PlayIcon, StopIcon } from "../lib/icons"
import { prefersReducedMotion, useSegmentedIndicator } from "../lib/motion"
import { sleep, StageCursor, tokenMs } from "../lib/stage-cursor"
import { playgrounds } from "../playgrounds"
import "./showcase.css"

/**
 * The components index as a catalog of live cards. Every card is the real
 * component, mounted as it nears the screen and scaled to fit its tile.
 * "Watch agents" sends three agent cursors across the cards on screen;
 * each runs the card's own steps through the agent bridge.
 */

const FILTERS = ["All", ...COMPONENT_FAMILIES]
const COMPACT = new Set(["button", "stateful-button", "copy-button", "magnetic-action", "toggle", "checkbox", "switch", "segmented-control", "rating", "select", "input", "slider", "status-glyph", "status-indicator", "thinking-indicator", "progress", "meter", "avatar", "separator", "animated-number", "hold-to-confirm", "slide-to-confirm", "fuse-undo-button", "inline-confirm", "date-input", "time-input", "number-input", "password-input", "model-selector", "effort-selector", "disclosure-pill", "tooltip", "popover", "dialog", "alert-dialog", "hover-card", "drawer", "toast", "menu", "inline-editable-text", "inline-search", "pagination", "breadcrumb-trail"])
const RICH = new Set(["command", "waterfall", "timeline", "interactive-metric-card", "resizable", "tree", "terminal", "conversation", "diff-review", "approval-request", "question-card", "prompt-composer", "plan", "outcome-summary", "action-log", "tool-call", "reasoning", "reorder-list", "collapsible-stack", "upload-progress-card"])

/** Steps the tour can run in place, without opening a popup over the page. */
const TOUR_ACTIONS = new Set(["setValue", "setChecked", "setPressed", "press", "increment", "decrement", "expand", "collapse", "setPage", "toggleVisible"])
const TOUR_SKIP = new Set(["copy-button", "toast", "command", "date-picker", "hover-card", "tooltip"])

const stepsOf = (item: RegistryItem) => parseSteps(playgrounds[item.name]?.steps)

const tourable = (item: RegistryItem) => {
  const steps = stepsOf(item)
  return item.category !== "Overlay" && !TOUR_SKIP.has(item.name) && steps.length > 0 && steps.every((s) => TOUR_ACTIONS.has(s.action))
}

const matches = (item: RegistryItem, term: string) => {
  const hay = [item.title, item.name, item.description, item.category].join(" ").toLowerCase()
  return term.trim().toLowerCase().split(/\s+/).every((word) => hay.includes(word))
}

/** One live card. The demo mounts once the card nears the screen. */
function LiveCard(props: { item: RegistryItem; mounted: boolean; mark?: AgentMark; register: (name: string, el: HTMLElement) => void }) {
  let stage: HTMLDivElement | undefined
  let fit: HTMLDivElement | undefined
  const href = () => `/components/${props.item.name}`
  const defaults = () => Object.fromEntries((props.item.controls ?? []).map((c) => [c.name, c.default]))

  // Scale demos that are bigger than their tile, so every card reads as a whole.
  onSettled(() => {
    if (!stage || !fit) return
    const measure = () => {
      if (!stage || !fit) return
      fit.style.scale = ""
      const w = fit.scrollWidth
      const h = fit.scrollHeight
      const k = Math.min(1, (stage.clientWidth - 24) / Math.max(1, w), (stage.clientHeight - 24) / Math.max(1, h))
      fit.style.scale = k < 0.995 ? String(Math.max(0.5, k)) : ""
    }
    const ro = new ResizeObserver(() => requestAnimationFrame(measure))
    ro.observe(stage)
    ro.observe(fit)
    return () => ro.disconnect()
  })

  return (
    <div class="cat-card" data-preview-size={COMPACT.has(props.item.name) ? "compact" : RICH.has(props.item.name) ? "rich" : "standard"} data-card={props.item.name} data-agent-mark={props.mark} ref={(el) => props.register(props.item.name, el)}>
      <div class="cat-card-stage" ref={stage}>
        <div class="cat-card-fit" ref={fit}>
          <Show when={props.mounted}>
            <Loading fallback={null}>
              <Dynamic component={playgrounds[props.item.name].Demo} v={defaults()} />
            </Loading>
          </Show>
        </div>
      </div>
      <a
        class="cat-card-meta"
        href={href()}
        onPointerEnter={() => prefetchComponent(props.item.name)}
        onFocus={() => prefetchComponent(props.item.name)}
        data-agent-hidden
      >
        <span class="cat-card-title" data-vt-title={href()}>
          {props.item.title}
        </span>
        <Show when={props.mark}>
          {(mark) => (
            <span
              class="cat-card-mark"
              data-mark={mark()}
              role="img"
              aria-label={mark() === "ok" ? "An agent operated it" : mark() === "guard" ? "Waits for a person" : "The agent's call was refused"}
            >
              <MarkIcon mark={mark()} />
            </span>
          )}
        </Show>
        <span class="cat-card-end">
          <span class="cat-card-open" aria-hidden="true"><ArrowIcon /></span>
        </span>
      </a>
    </div>
  )
}

function Catalog() {
  const [filter, setFilter] = createSignal("All")
  const [view, setView] = createSignal<"live" | "index">(() => matchMedia("(max-width: 760px)").matches ? "index" : "live")
  const [query, setQuery] = createSignal("")
  const [mounted, setMounted] = createSignal<ReadonlySet<string>>(new Set())
  const [marks, setMarks] = createSignal<Readonly<Record<string, AgentMark>>>({})
  const [touring, setTouring] = createSignal(false)
  const [status, setStatus] = createSignal("")

  const visibleFamilies = createMemo(() => COMPONENT_FAMILIES.filter(family =>
    (filter() === "All" || family === filter()) && familyItems(family).some(item => matches(item, query()))))
  const itemsFor = (family: string) => familyItems(family).filter(item => matches(item, query()))
  const visible = createMemo(() => visibleFamilies().flatMap(itemsFor))

  let filters: HTMLDivElement | undefined
  let indicator: HTMLSpanElement | undefined
  let grid: HTMLDivElement | undefined
  let stage: HTMLDivElement | undefined
  let viewGroup: HTMLDivElement | undefined
  let viewIndicator: HTMLSpanElement | undefined
  let overlay: HTMLDivElement | undefined
  let tourButton: HTMLButtonElement | undefined
  useSegmentedIndicator(
    () => filters,
    () => indicator,
    () => filter(),
  )

  useSegmentedIndicator(() => viewGroup, () => viewIndicator, () => view())

  const cards = new Map<string, HTMLElement>()
  let mountIO: IntersectionObserver | undefined
  const names = new WeakMap<Element, string>()
  const register = (name: string, el: HTMLElement) => {
    const previous = cards.get(name)
    if (previous && previous !== el) mountIO?.unobserve(previous)
    cards.set(name, el)
    names.set(el, name)
    mountIO?.observe(el)
  }

  onSettled(() => {
    mountIO = new IntersectionObserver(
      (entries) => {
        const add = entries.filter((e) => e.isIntersecting).map((e) => names.get(e.target)!)
        if (!add.length) return
        setMounted((prev) => new Set([...prev, ...add]))
        for (const e of entries) if (e.isIntersecting) mountIO?.unobserve(e.target)
      },
      { rootMargin: "600px 0px" },
    )
    for (const el of cards.values()) mountIO.observe(el)
    return () => {
      mountIO?.disconnect()
      stopTour()
    }
  })

  const reflow = (update: () => void) => {
    stopTour()
    setStatus("")
    // Filtering changes membership, not order. Commit immediately: inverse
    // motion on retained rows can sweep them through newly inserted siblings.
    update()
  }
  const switchView = (next: "live" | "index") => {
    if (next === view()) return
    stopTour()
    setStatus("")
    setView(next)
  }

  // ---------- Agent tour ----------
  let run: AbortController | undefined
  let cursors: StageCursor[] = []

  let stopNote = "Stopped."
  function stopTour(note = "Stopped.") {
    stopNote = note
    run?.abort()
    run = undefined
    for (const c of cursors) c.hide()
    const old = cursors
    cursors = []
    setTimeout(() => old.forEach((c) => c.destroy()), 400)
    setTouring(false)
  }

  async function startTour() {
    if (touring()) {
      stopTour()
      setStatus("Stopped.")
      return
    }
    if (!stage || !overlay || !grid || view() !== "live") return
    const liveGrid = grid
    const signal = (run = new AbortController()).signal
    setTouring(true)
    setMarks({})
    setStatus("Agents running…")
    const viewport = { top: 72, bottom: innerHeight - 8 }
    const queue = visible()
      .filter(tourable)
      .map((item) => ({ item, el: cards.get(item.name) }))
      .filter((c): c is { item: RegistryItem; el: HTMLElement } => {
        if (!c.el?.isConnected) return false
        const r = c.el.getBoundingClientRect()
        return r.top >= viewport.top - 40 && r.bottom <= viewport.bottom + 40 && r.height > 0
      })
    if (!queue.length) {
      setStatus("No runnable previews in view.")
      stopTour()
      return
    }
    const at = new Map(queue.map((c) => [c, c.el.getBoundingClientRect()]))
    const lefts = [...new Set([...at.values()].map((r) => Math.round(r.left)))].sort((a, b) => a - b)
    const tops = [...new Set([...at.values()].map((r) => Math.round(r.top)))].sort((a, b) => a - b)
    const col = (c: (typeof queue)[number]) => lefts.indexOf(Math.round(at.get(c)!.left))
    const row = (c: (typeof queue)[number]) => tops.indexOf(Math.round(at.get(c)!.top))
    queue.sort((a, b) => (col(a) % 2) - (col(b) % 2) || row(a) - row(b) || col(a) - col(b))

    const s = stage.getBoundingClientRect()
    const b = tourButton?.getBoundingClientRect()
    const k = stage.offsetWidth ? s.width / stage.offsetWidth : 1
    const origin = b ? { x: (b.left + b.width / 2 - s.left) / k, y: (b.top + b.height / 2 - s.top) / k } : { x: s.width / 2, y: -24 }
    cursors = ["Agent 01", "Agent 02", "Agent 03"].map((name, i) => {
      const c = new StageCursor(stage!, overlay!, name, i % 2 ? "line" : "solid", i % 2 ? -1 : 1)
      c.place(origin.x, origin.y)
      return c
    })

    let done = 0
    let held = 0
    let failed = 0
    const take = () => queue.shift()
    const worker = async (cursor: StageCursor, delay: number) => {
      await sleep(delay, signal)
      for (let next = take(); next; next = take()) {
        const mark = await runSteps(cursor, next.el, stepsOf(next.item), signal)
        const name = next.item.name
        setMarks((prev) => ({ ...prev, [name]: mark }))
        if (mark === "ok") done++
        else if (mark === "guard") held++
        else failed++
      }
      cursor.hide()
    }

    const takeOver = (event: Event) => {
      if (!(event.target as Element).closest?.("[data-agent-hidden]")) {
        stopTour("You took over.")
        setStatus("You took over.")
      }
    }
    liveGrid.addEventListener("pointerdown", takeOver, { capture: true })
    liveGrid.addEventListener("keydown", takeOver, { capture: true })
    try {
      const gap = prefersReducedMotion() ? 0 : tokenMs(stage, "--sd-duration-fast", 150)
      await Promise.all(cursors.map((c, i) => worker(c, i * gap)))
      setStatus(`${done} ${done === 1 ? "component" : "components"} operated through the bridge${held ? `, ${held} held for a person` : ""}${failed ? `, ${failed} refused` : ""}.`)
    } catch {
      if (run?.signal === signal || (signal.aborted && touring())) setStatus(signal.aborted ? stopNote : "")
    } finally {
      liveGrid.removeEventListener("pointerdown", takeOver, { capture: true })
      liveGrid.removeEventListener("keydown", takeOver, { capture: true })
      if (run?.signal === signal) stopTour()
    }
  }

  return (
    <article class="showcase catalog">
      <header class="showcase-head" data-agent-hidden>
        <h1 class="showcase-title">Components</h1>
      </header>

      <div class="showcase-toolbar showcase-toolbar-stacked" data-agent-hidden>
        <div class="showcase-filters-wrap">
          <div class="showcase-filters" ref={filters} role="group" aria-label="Filter by family">
            <span class="nav-indicator showcase-filter-indicator" ref={indicator} aria-hidden="true" />
            <For each={FILTERS}>
              {(cat) => (
                <button type="button" class="showcase-filter" aria-pressed={filter() === cat ? "true" : "false"} onClick={() => filter() !== cat && reflow(() => setFilter(cat))}>
                  {cat}
                </button>
              )}
            </For>
          </div>
        </div>
        <div class="showcase-subbar">
          <select class="showcase-mobile-filter" aria-label="Component family" value={filter()} onChange={e => reflow(() => setFilter(e.currentTarget.value))}>
            <For each={FILTERS}>{family => <option value={family}>{family === "All" ? "All families" : family}</option>}</For>
          </select>
          <div class="showcase-filter-input">
            <FilterIcon />
            <input
              type="search"
              aria-label="Filter components"
              placeholder="Filter…"
              value={query()}
              onInput={(event) => reflow(() => setQuery(event.currentTarget.value))}
            />
            <Show when={query()}>
              <button type="button" class="showcase-clear-btn" aria-label="Clear filter" onClick={() => reflow(() => setQuery(""))}>
                <ClearIcon />
              </button>
            </Show>
          </div>
          <div ref={viewGroup} class="showcase-view" role="group" aria-label="View">
            <span class="nav-indicator showcase-view-indicator" ref={viewIndicator} aria-hidden="true" />
            <button type="button" aria-pressed={view() === "live" ? "true" : "false"} onClick={() => switchView("live")}>Live</button>
            <button type="button" aria-pressed={view() === "index" ? "true" : "false"} onClick={() => switchView("index")}>Index</button>
          </div>
          <button type="button" ref={tourButton} class={["tour-btn", { running: touring(), "tour-hidden": view() !== "live" }]} onClick={startTour} aria-pressed={touring() ? "true" : "false"}>
            <Show when={touring()} fallback={<PlayIcon />}><StopIcon /></Show>
            <span>{touring() ? "Stop agents" : "Watch agents"}</span>
          </button>
        </div>
        <p class={["tour-status", { "sr-only": !status() || touring() }]} role="status" aria-live="polite">
          {status() || (query() ? `${visible().length} ${visible().length === 1 ? "component" : "components"}` : "")}
        </p>
      </div>

      <div class="catalog-stage" ref={stage}>
        <Show when={visible().length} fallback={
          <p class="showcase-empty" data-agent-hidden>
            Nothing matches “{query()}”.{" "}
            <button type="button" onClick={() => reflow(() => setQuery(""))}>Clear filter</button>
          </p>
        }>
          <div class="catalog-families" ref={grid}>
            <For each={visibleFamilies()}>
              {(family) => (
                <section class="catalog-family">
                  <Show when={filter() === "All"}><h2 class="showcase-family-title" data-agent-hidden>{family}</h2></Show>
                  <Show when={view() === "live"} fallback={
                    <ul class="catalog-index" data-agent-hidden>
                      <For each={itemsFor(family)}>{item => (
                        <li data-index-component={item.name}>
                          <a class="catalog-index-row" href={`/components/${item.name}`}
                            onPointerEnter={() => prefetchComponent(item.name)} onFocus={() => prefetchComponent(item.name)}>
                            <strong data-vt-title={`/components/${item.name}`}>{item.title}</strong>
                            <span>{item.description}</span>
                            <ArrowIcon />
                          </a>
                        </li>
                      )}</For>
                    </ul>
                  }>
                    <div class="catalog-grid">
                      <For each={itemsFor(family)}>{item => (
                        <LiveCard item={item} mounted={mounted().has(item.name)} mark={marks()[item.name]} register={register} />
                      )}</For>
                    </div>
                  </Show>
                </section>
              )}
            </For>
          </div>
        </Show>
        <div class="stage-overlay" ref={overlay} aria-hidden="true" />
      </div>
    </article>
  )
}

export { Catalog, LiveCard }
