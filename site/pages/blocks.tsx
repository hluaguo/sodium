import { createMemo, createSignal, For, Loading, onSettled, Show } from "solid-js"
import { Dynamic } from "@solidjs/web"
import { type RegistryItem } from "@registry/registry"
import { BLOCK_GROUPS, orderedBlocks } from "../lib/discovery"
import { prefetchComponent } from "../lib/docs-cache"
import { playgrounds } from "../playgrounds"
import { parseSteps, runSteps, type AgentMark } from "../lib/agent-run"
import { ArrowIcon, ClearIcon, CursorIcon, FilterIcon, MarkIcon, ResetIcon, StopIcon } from "../lib/icons"
import { useGlide, useSegmentedIndicator } from "../lib/motion"
import { StageCursor } from "../lib/stage-cursor"
import "./showcase.css"
import "./blocks.css"

/**
 * The blocks showcase: a compact index with an optional live view. Blocks mount as they
 * near the screen. "Run agent" sends a cursor through the block's steps over
 * the live bridge; touching any control hands control back immediately.
 */

const GROUPS = ["All", ...BLOCK_GROUPS]
const [group, setGroup] = createSignal("All")
const [query, setQuery] = createSignal("")
const [view, setView] = createSignal<"live" | "index">("index")
const matches = (content: string, term: string) =>
  term
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .every((word) => content.toLowerCase().includes(word))

function Exhibit(props: { item: RegistryItem; mounted: boolean; register: (name: string, el: HTMLElement) => void }) {
  const [reset, setReset] = createSignal(0)
  const [dirty, setDirty] = createSignal(false)
  const [running, setRunning] = createSignal(false)
  const [status, setStatus] = createSignal("")
  const [mark, setMark] = createSignal<AgentMark>()
  const href = () => `/blocks/${props.item.name}`
  let stage: HTMLDivElement | undefined
  let overlay: HTMLDivElement | undefined
  let runButton: HTMLButtonElement | undefined
  let run: AbortController | undefined
  let cursor: StageCursor | undefined
  let stopNote = "Stopped."

  function stop(note = "Stopped.") {
    stopNote = note
    run?.abort()
    run = undefined
    const old = cursor
    cursor = undefined
    old?.hide()
    if (old) setTimeout(() => old.destroy(), 400)
    setRunning(false)
  }
  onSettled(() => () => stop())

  async function start() {
    if (running()) {
      stop()
      setStatus("Stopped.")
      return
    }
    const steps = parseSteps(playgrounds[props.item.name]?.steps)
    if (!stage || !overlay || !steps.length) return
    const signal = (run = new AbortController()).signal
    setRunning(true)
    setDirty(true)
    setStatus("Agent running…")
    setMark(undefined)

    const s = stage.getBoundingClientRect()
    const b = runButton?.getBoundingClientRect()
    const k = stage.offsetWidth ? s.width / stage.offsetWidth : 1
    cursor = new StageCursor(stage, overlay, "Agent", "solid")
    cursor.place(b ? (b.left + b.width / 2 - s.left) / k : s.width / 2, b ? (b.top + b.height / 2 - s.top) / k : -24)

    const takeOver = (event: Event) => {
      if (!(event.target as Element).closest?.("[data-agent-hidden]")) {
        stop("You took over.")
        setStatus("You took over.")
      }
    }
    stage.addEventListener("pointerdown", takeOver, { capture: true })
    stage.addEventListener("keydown", takeOver, { capture: true })
    let calls = 0
    try {
      const result = await runSteps(cursor, stage, steps, signal, () => calls++)
      setMark(result)
      setStatus(
        result === "ok"
          ? `${calls} ${calls === 1 ? "call" : "calls"} through the agent bridge.`
          : result === "guard"
            ? "Held for a person to confirm."
            : "The bridge refused the call.",
      )
    } catch {
      if (run?.signal === signal) setStatus(signal.aborted ? stopNote : "")
    } finally {
      stage.removeEventListener("pointerdown", takeOver, { capture: true })
      stage.removeEventListener("keydown", takeOver, { capture: true })
      if (run?.signal === signal) stop()
    }
  }

  return (
    <section class="exhibit block-showcase-item" data-block-key={props.item.name} ref={(el) => props.register(props.item.name, el)}>
      <header class="exhibit-head" data-agent-hidden>
        <h2 class="exhibit-title" data-toc-skip>
          <a href={href()} data-vt-title={href()} onPointerEnter={() => prefetchComponent(props.item.name)} onFocus={() => prefetchComponent(props.item.name)}>
            {props.item.title}
          </a>
          <Show when={mark()}>
            {(m) => (
              <span class="exhibit-mark" data-mark={m()} role="img" aria-label={m() === "ok" ? "An agent ran it" : m() === "guard" ? "Waits for a person" : "The agent's call was refused"}>
                <MarkIcon mark={m()} />
              </span>
            )}
          </Show>
        </h2>
        <p class="exhibit-desc">{props.item.description}</p>
        <div class="exhibit-actions">
          <button type="button" class="exhibit-action exhibit-secondary" style={{ visibility: dirty() ? "visible" : "hidden" }} onClick={() => {
            stop()
            setReset(n => n + 1)
            setDirty(false)
            setMark(undefined)
            setStatus("")
          }} aria-label={`Reset ${props.item.title}`}>
            <ResetIcon />
            <span>Reset</span>
          </button>
          <button
            type="button"
            ref={runButton}
            class={["exhibit-run", { running: running() }]}
            onClick={start}
            aria-pressed={running() ? "true" : "false"}
            aria-label={running() ? `Stop the agent in ${props.item.title}` : `Let an agent run ${props.item.title}`}
          >
            <Show when={running()} fallback={<CursorIcon />}>
              <StopIcon />
            </Show>
            <span>{running() ? "Stop" : "Run agent"}</span>
          </button>
        </div>
      </header>
      <div class="exhibit-stage" ref={stage}
        onInput={() => setDirty(true)}
        onChange={() => setDirty(true)}
        onClick={e => {
          if ((e.target as Element).closest("button, input, select, textarea, [role=button], [role=option], [role=radio], [role=checkbox], [role=switch], [role=tab], [role=slider]")) setDirty(true)
        }}
        onPointerUp={e => {
          if ((e.target as Element).closest("[role=slider], [data-slot=resize-handle]")) setDirty(true)
        }}
        onKeyDown={e => {
          if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Enter", " "].includes(e.key) && (e.target as Element).closest("[role], button, input")) setDirty(true)
        }}>

        <div class="exhibit-demo" data-sodium-block>
          <Show when={props.mounted}>
            <For each={[reset()]}>
              {() => (
                <Loading fallback={null}>
                  <Dynamic component={playgrounds[props.item.name].Demo} v={{}} />
                </Loading>
              )}
            </For>
          </Show>
        </div>
        <div class="stage-overlay" ref={overlay} aria-hidden="true" />
      </div>
      <p class={["exhibit-status", { "sr-only": !status() }]} role="status" aria-live="polite" data-agent-hidden>
        {status()}
      </p>
    </section>
  )
}

/** The same blocks as a scannable list; one highlight glides smoothly to the row under the pointer. */
function BlockIndex(props: { items: RegistryItem[]; grouped: boolean }) {
  let wrap: HTMLDivElement | undefined
  let pill: HTMLSpanElement | undefined
  useGlide(() => wrap, () => pill)
  return (
    <div class="block-index" ref={wrap} data-agent-hidden>
      <span class="nav-indicator block-index-glide" ref={pill} aria-hidden="true" />
      <For each={BLOCK_GROUPS}>
        {category => (
          <Show when={props.items.some(block => block.block!.group === category)}>
            <section class="block-index-family">
              <Show when={props.grouped}><h2 class="showcase-family-title">{category}</h2></Show>
              <ul class="block-index-list">
                <For each={props.items.filter(block => block.block!.group === category)}>
                  {block => (
                    <li data-block-key={block.name}>
                      <a class="block-index-row block-index-card" href={`/blocks/${block.name}`}
                        onPointerEnter={() => prefetchComponent(block.name)} onFocus={() => prefetchComponent(block.name)}>
                        <strong data-vt-title={`/blocks/${block.name}`}>{block.title}</strong>
                        <span class="block-index-desc">{block.description}</span>
                        <span class="block-index-go" aria-hidden="true"><ArrowIcon /></span>
                      </a>
                    </li>
                  )}
                </For>
              </ul>
            </section>
          </Show>
        )}
      </For>
    </div>
  )
}

function Blocks() {
  const filtered = createMemo(() =>
    orderedBlocks.filter(
      (block) =>
        (group() === "All" || block.block!.group === group()) &&
        matches([block.title, block.name, block.description, block.block!.group, ...block.block!.features].join(" "), query()),
    ),
  )
  const [mounted, setMounted] = createSignal<ReadonlySet<string>>(new Set())
  let filters: HTMLDivElement | undefined
  let indicator: HTMLSpanElement | undefined
  let viewGroup: HTMLDivElement | undefined
  let viewIndicator: HTMLSpanElement | undefined
  useSegmentedIndicator(
    () => filters,
    () => indicator,
    () => group(),
  )
  useSegmentedIndicator(
    () => viewGroup,
    () => viewIndicator,
    () => view(),
  )

  const names = new WeakMap<Element, string>()
  const known = new Set<HTMLElement>()
  let mountIO: IntersectionObserver | undefined
  const register = (name: string, el: HTMLElement) => {
    names.set(el, name)
    if (mountIO) mountIO.observe(el)
    else known.add(el)
  }
  onSettled(() => {
    mountIO = new IntersectionObserver(
      (entries) => {
        const add = entries.filter((e) => e.isIntersecting).map((e) => names.get(e.target)!)
        if (!add.length) return
        setMounted((prev) => new Set([...prev, ...add]))
        for (const e of entries) if (e.isIntersecting) mountIO?.unobserve(e.target)
      },
      { rootMargin: "100% 0px" },
    )
    for (const el of known) {
      if (!el.isConnected) continue
      mountIO.observe(el)
    }
    known.clear()
    return () => {
      mountIO?.disconnect()
    }
  })

  return (
    <article class="showcase blocks-showcase">
      <header class="showcase-head" data-agent-hidden>
        <h1 class="showcase-title">Blocks</h1>
      </header>

      <div class="showcase-toolbar showcase-toolbar-stacked" data-agent-hidden>
        <div class="showcase-filters-wrap">
          <div class="showcase-filters showcase-filters-rail blocks-category-filters" ref={filters} role="group" aria-label="Filter blocks by group">
            <span class="nav-indicator showcase-filter-indicator blocks-filter-indicator" ref={indicator} aria-hidden="true" />
            <For each={GROUPS}>
              {(item) => (
                <button
                  type="button"
                  class="showcase-filter"
                  aria-pressed={group() === item ? "true" : "false"}
                  onClick={() => group() !== item && setGroup(item)}
                >
                  {item}
                </button>
              )}
            </For>
          </div>
        </div>
        <div class="showcase-subbar">
          <select class="showcase-mobile-filter" aria-label="Block group" value={group()} onChange={e => setGroup(e.currentTarget.value)}>
            <For each={GROUPS}>{category => <option value={category}>{category === "All" ? "All groups" : category}</option>}</For>
          </select>
          <div class="showcase-filter-input">
            <FilterIcon />
            <input
              type="search"
              aria-label="Search blocks"
              placeholder="Filter…"
              value={query()}
              onInput={(event) => setQuery(event.currentTarget.value)}
            />
            <Show when={query()}>
              <button type="button" class="showcase-clear-btn" aria-label="Clear filter" onClick={() => setQuery("")}>
                <ClearIcon />
              </button>
            </Show>
          </div>
          <span class="sr-only" role="status" aria-live="polite">
            {filtered().length} {filtered().length === 1 ? "block" : "blocks"}
          </span>
          <div ref={viewGroup} class="showcase-view" role="group" aria-label="View">
            <span class="nav-indicator showcase-view-indicator" ref={viewIndicator} aria-hidden="true" />
            <button type="button" aria-pressed={view() === "index" ? "true" : "false"} onClick={() => setView("index")}>Index</button>
            <button type="button" aria-pressed={view() === "live" ? "true" : "false"} onClick={() => setView("live")}>Live</button>
          </div>
        </div>
      </div>

      <Show
        when={filtered().length}
        fallback={
          <p class="showcase-empty" data-agent-hidden>
            Nothing matches “{query()}”.{" "}
            <button type="button" onClick={() => setQuery("")}>
              Clear filter
            </button>
          </p>
        }
      >
        <Show when={view() === "live"} fallback={<BlockIndex items={filtered()} grouped={group() === "All"} />}>
          <div class="exhibit-families">
            <For each={BLOCK_GROUPS}>{category => (
              <Show when={filtered().some(block => block.block!.group === category)}>
                <section class="exhibit-family">
                  <Show when={group() === "All"}><h2 class="showcase-family-title" data-agent-hidden>{category}</h2></Show>
                  <div class="exhibits">
                    <For each={filtered().filter(block => block.block!.group === category)}>{block => <Exhibit item={block} mounted={mounted().has(block.name)} register={register} />}</For>
                  </div>
                </section>
              </Show>
            )}</For>
          </div>
        </Show>
      </Show>

    </article>
  )
}

export { Blocks }
