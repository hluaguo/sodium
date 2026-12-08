import { createMemo, createSignal, For, Loading, onSettled, Show } from "solid-js"
import { Dynamic } from "@solidjs/web"
import { CATEGORIES, components, type RegistryItem } from "@registry/registry"
import { flip } from "@registry/shared/lib/sodium-flip"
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

const primitives = components.filter((c) => !c.block)
const FILTERS = ["All", ...CATEGORIES.filter((cat) => primitives.some((c) => c.category === cat))]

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
      const k = Math.min(1, (stage.clientWidth - 32) / Math.max(1, w), (stage.clientHeight - 32) / Math.max(1, h))
      fit.style.scale = k < 0.995 ? String(Math.max(0.6, k)) : ""
    }
    const ro = new ResizeObserver(() => requestAnimationFrame(measure))
    ro.observe(stage)
    ro.observe(fit)
    return () => ro.disconnect()
  })

  return (
    <div class="cat-card" data-card={props.item.name} data-agent-mark={props.mark} ref={(el) => props.register(props.item.name, el)}>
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
          <span class="cat-card-cat">{props.item.category}</span>
          <span class="cat-card-open" aria-hidden="true">
            Docs <ArrowIcon />
          </span>
        </span>
      </a>
    </div>
  )
}

function Catalog() {
  const [filter, setFilter] = createSignal("All")
  const [query, setQuery] = createSignal("")
  const [mounted, setMounted] = createSignal<ReadonlySet<string>>(new Set())
  const [marks, setMarks] = createSignal<Readonly<Record<string, AgentMark>>>({})
  const [touring, setTouring] = createSignal(false)
  const [status, setStatus] = createSignal("")

  const visible = createMemo(() => primitives.filter((c) => (filter() === "All" || c.category === filter()) && matches(c, query())))

  let filters: HTMLDivElement | undefined
  let indicator: HTMLSpanElement | undefined
  let grid: HTMLDivElement | undefined
  let stage: HTMLDivElement | undefined
  let overlay: HTMLDivElement | undefined
  let tourButton: HTMLButtonElement | undefined
  useSegmentedIndicator(
    () => filters,
    () => indicator,
    () => filter(),
  )

  const cards = new Map<string, HTMLElement>()
  let mountIO: IntersectionObserver | undefined
  let revealIO: IntersectionObserver | undefined
  const names = new WeakMap<Element, string>()
  const register = (name: string, el: HTMLElement) => {
    cards.set(name, el)
    names.set(el, name)
    mountIO?.observe(el)
    if (!el.hasAttribute("data-in")) revealIO?.observe(el)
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
    revealIO = new IntersectionObserver(
      (entries) => {
        const arriving = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left)
        arriving.forEach((e, k) => {
          const el = e.target as HTMLElement
          el.style.setProperty("--k", String(Math.min(k, 8)))
          el.setAttribute("data-in", "")
          revealIO?.unobserve(el)
        })
      },
      { rootMargin: "0px 0px -6% 0px" },
    )
    grid?.setAttribute("data-reveal", "")
    for (const el of cards.values()) {
      mountIO.observe(el)
      if (!el.hasAttribute("data-in")) revealIO.observe(el)
    }
    return () => {
      mountIO?.disconnect()
      revealIO?.disconnect()
      stopTour()
    }
  })

  const rows = () =>
    grid
      ? [...grid.children].filter((n): n is HTMLElement => n instanceof HTMLElement && n.hasAttribute("data-card")).map((el) => ({ el, key: names.get(el) ?? "" }))
      : []
  const reflow = (update: () => void) => {
    const current = rows()
    if (!current.length) return update()
    flip(current, () => {
      update()
      return true
    })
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
    if (touring()) return stopTour()
    if (!stage || !overlay || !grid) return
    const signal = (run = new AbortController()).signal
    setTouring(true)
    setMarks({})
    const view = { top: 72, bottom: innerHeight - 8 }
    const queue = visible()
      .filter(tourable)
      .map((item) => ({ item, el: cards.get(item.name) }))
      .filter((c): c is { item: RegistryItem; el: HTMLElement } => {
        if (!c.el) return false
        const r = c.el.getBoundingClientRect()
        return r.top >= view.top - 40 && r.bottom <= view.bottom + 40 && r.height > 0
      })
    if (!queue.length) {
      setStatus("Scroll to some cards first.")
      setTouring(false)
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
    let refused = 0
    const take = () => queue.shift()
    const worker = async (cursor: StageCursor, delay: number) => {
      await sleep(delay, signal)
      for (let next = take(); next; next = take()) {
        const mark = await runSteps(cursor, next.el, stepsOf(next.item), signal, (call) => setStatus(`${cursor.name} · ${call}`))
        const name = next.item.name
        setMarks((prev) => ({ ...prev, [name]: mark }))
        if (mark === "ok") done++
        else refused++
      }
      cursor.hide()
    }

    const takeOver = (event: Event) => {
      if (!(event.target as Element).closest?.("[data-agent-hidden]")) stopTour("You took over.")
    }
    grid.addEventListener("pointerdown", takeOver, { capture: true })
    grid.addEventListener("keydown", takeOver, { capture: true })
    try {
      const gap = prefersReducedMotion() ? 0 : tokenMs(stage, "--sd-duration-fast", 150)
      await Promise.all(cursors.map((c, i) => worker(c, i * gap)))
      setStatus(`${done} ${done === 1 ? "component" : "components"} operated through the bridge${refused ? `, ${refused} held for a person` : ""}.`)
    } catch {
      setStatus(signal.aborted ? stopNote : "")
    } finally {
      grid.removeEventListener("pointerdown", takeOver, { capture: true })
      grid.removeEventListener("keydown", takeOver, { capture: true })
      if (run?.signal === signal) stopTour()
    }
  }

  return (
    <article class="showcase catalog">
      <header class="showcase-head" data-agent-hidden>
        <p class="eyebrow">Primitives &amp; Micro-interactions</p>
        <h1 class="showcase-title">
          Components<sup>{primitives.length}</sup>
        </h1>
        <p class="showcase-lede">
          Every card is a live component you can try right here. Click any title to open its playground, React &amp; Solid source, and agent prompt.
        </p>
      </header>

      <div class="showcase-toolbar" data-agent-hidden>
        <div class="showcase-filters-wrap">
          <div class="showcase-filters" ref={filters} role="group" aria-label="Filter by category">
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
        <div class="showcase-tools">
          <label class="showcase-filter-input">
            <FilterIcon />
            <input
              type="search"
              aria-label="Filter components"
              placeholder="Filter list…"
              value={query()}
              onInput={(event) => reflow(() => setQuery(event.currentTarget.value))}
            />
            <Show when={query()}>
              <button type="button" class="showcase-clear-btn" aria-label="Clear filter" onClick={() => reflow(() => setQuery(""))}>
                <ClearIcon />
              </button>
            </Show>
          </label>
          <button type="button" ref={tourButton} class={["tour-btn", { running: touring() }]} onClick={startTour} aria-pressed={touring() ? "true" : "false"}>
            <Show when={touring()} fallback={<PlayIcon />}>
              <StopIcon />
            </Show>
            <span>{touring() ? "Stop agents" : "Watch agents"}</span>
          </button>
        </div>
        <p class="tour-status" role="status" aria-live="polite">
          {status() || (query() ? `${visible().length} ${visible().length === 1 ? "component" : "components"}` : "")}
        </p>
      </div>

      <div class="catalog-stage" ref={stage}>
        <div class="catalog-grid" ref={grid}>
          <For
            each={visible()}
            fallback={
              <p class="showcase-empty" data-agent-hidden>
                Nothing matches “{query()}”.{" "}
                <button type="button" onClick={() => reflow(() => setQuery(""))}>
                  Clear filter
                </button>
              </p>
            }
          >
            {(item) => <LiveCard item={item} mounted={mounted().has(item.name)} mark={marks()[item.name]} register={register} />}
          </For>
        </div>
        <div class="stage-overlay" ref={overlay} aria-hidden="true" />
      </div>

      <a class="showcase-next" href="/blocks" data-agent-hidden>
        <span class="eyebrow">Next step</span>
        <strong>Blocks</strong>
        <span class="muted">Complete application screens and motion studies built from these primitives.</span>
      </a>
    </article>
  )
}

export { Catalog, LiveCard }
