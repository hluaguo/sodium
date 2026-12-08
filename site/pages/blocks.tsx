import { createMemo, createSignal, For, Loading, onSettled, Show } from "solid-js"
import { Dynamic } from "@solidjs/web"
import { freeBlocks, type RegistryItem } from "@registry/registry"
import { flip } from "@registry/shared/lib/sodium-flip"
import { playgrounds } from "../playgrounds"
import { parseSteps, runSteps, type AgentMark } from "../lib/agent-run"
import { ArrowIcon, ClearIcon, CursorIcon, FilterIcon, MarkIcon, ResetIcon, StopIcon } from "../lib/icons"
import { useGlide, useSegmentedIndicator } from "../lib/motion"
import { StageCursor } from "../lib/stage-cursor"
import "./showcase.css"
import "./blocks.css"

/**
 * The blocks showcase: every block as a numbered exhibit, mounted live as it
 * nears the screen. "Run agent" sends a cursor through the block's steps over
 * the live bridge; touching any control hands control back immediately.
 */

const groups = [...new Set(freeBlocks.map((block) => block.block!.group))]
const GROUPS = ["All", ...groups.filter((g) => g === "Motion & Presentation"), ...groups.filter((g) => g !== "Motion & Presentation")]
const order = new Map(freeBlocks.map((block, i) => [block.name, i]))
const [group, setGroup] = createSignal("All")
const [query, setQuery] = createSignal("")
const [view, setView] = createSignal<"live" | "index">("live")
const matches = (content: string, term: string) =>
  term
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .every((word) => content.toLowerCase().includes(word))

const numberOf = (item: RegistryItem) => String((order.get(item.name) ?? 0) + 1).padStart(2, "0")

function Exhibit(props: { item: RegistryItem; mounted: boolean; register: (name: string, el: HTMLElement) => void }) {
  const [reset, setReset] = createSignal(0)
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
    if (running()) return stop()
    const steps = parseSteps(playgrounds[props.item.name]?.steps)
    if (!stage || !overlay || !steps.length) return
    const signal = (run = new AbortController()).signal
    setRunning(true)
    setMark(undefined)

    const s = stage.getBoundingClientRect()
    const b = runButton?.getBoundingClientRect()
    const k = stage.offsetWidth ? s.width / stage.offsetWidth : 1
    cursor = new StageCursor(stage, overlay, "Agent", "solid")
    cursor.place(b ? (b.left + b.width / 2 - s.left) / k : s.width / 2, b ? (b.top + b.height / 2 - s.top) / k : -24)

    const takeOver = (event: Event) => {
      if (!(event.target as Element).closest?.("[data-agent-hidden]")) stop("You took over.")
    }
    stage.addEventListener("pointerdown", takeOver, { capture: true })
    stage.addEventListener("keydown", takeOver, { capture: true })
    let calls = 0
    try {
      const result = await runSteps(cursor, stage, steps, signal, (call) => {
        calls++
        setStatus(call)
      })
      setMark(result)
      setStatus(
        result === "ok"
          ? `${calls} ${calls === 1 ? "call" : "calls"} through the agent bridge.`
          : result === "guard"
            ? "Held for a person to confirm."
            : "The bridge refused the call.",
      )
    } catch {
      setStatus(signal.aborted ? stopNote : "")
    } finally {
      stage.removeEventListener("pointerdown", takeOver, { capture: true })
      stage.removeEventListener("keydown", takeOver, { capture: true })
      if (run?.signal === signal) stop()
    }
  }

  return (
    <section class="exhibit block-showcase-item" data-block-key={props.item.name} ref={(el) => props.register(props.item.name, el)}>
      <header class="exhibit-head" data-agent-hidden>
        <p class="exhibit-eyebrow">
          <span>{numberOf(props.item)}</span>
          <span>{props.item.block!.group}</span>
        </p>
        <h2 class="exhibit-title" data-toc-skip>
          <a href={href()} data-vt-title={href()}>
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
          <button type="button" class="exhibit-action exhibit-secondary" onClick={() => setReset((n) => n + 1)} aria-label={`Reset ${props.item.title}`}>
            <ResetIcon />
            <span>Reset</span>
          </button>
          <a class="exhibit-action exhibit-secondary" href={href()}>
            <span>Inspect</span>
            <ArrowIcon />
          </a>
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
      <div class="exhibit-stage" ref={stage}>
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
      <p class="exhibit-status" role="status" aria-live="polite" data-agent-hidden>
        {status()}
      </p>
    </section>
  )
}

/** The same blocks as a scannable list; one highlight glides smoothly to the row under the pointer. */
function BlockIndex(props: { items: RegistryItem[]; list: (el: HTMLOListElement) => void }) {
  let wrap: HTMLDivElement | undefined
  let pill: HTMLSpanElement | undefined
  useGlide(
    () => wrap,
    () => pill,
  )
  return (
    <div class="block-index" ref={wrap} data-agent-hidden>
      <span class="nav-indicator block-index-glide" ref={pill} aria-hidden="true" />
      <ol class="block-index-list" ref={props.list}>
        <For each={props.items}>
          {(block, i) => (
            <li data-block-key={block.name} style={{ "--i": String(Math.min(i(), 12)) }}>
              <a class="block-index-row block-index-card" href={`/blocks/${block.name}`}>
                <span class="block-index-num">{numberOf(block)}</span>
                <strong data-vt-title={`/blocks/${block.name}`}>{block.title}</strong>
                <span class="block-index-desc">{block.description}</span>
                <span class="block-index-group">{block.block!.group}</span>
                <span class="block-index-go">
                  <ArrowIcon />
                </span>
              </a>
            </li>
          )}
        </For>
      </ol>
    </div>
  )
}

function Blocks() {
  const filtered = createMemo(() =>
    freeBlocks.filter(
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
  let exhibits: HTMLDivElement | undefined
  let indexList: HTMLOListElement | undefined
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
  let revealIO: IntersectionObserver | undefined
  const register = (name: string, el: HTMLElement) => {
    names.set(el, name)
    known.add(el)
    mountIO?.observe(el)
    revealIO?.observe(el)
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
    revealIO = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue
          e.target.setAttribute("data-in", "")
          revealIO?.unobserve(e.target)
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    )
    for (const el of known) {
      if (!el.isConnected) continue
      mountIO.observe(el)
      revealIO.observe(el)
    }
    known.clear()
    return () => {
      mountIO?.disconnect()
      revealIO?.disconnect()
    }
  })

  const rows = () => {
    const container = view() === "index" ? indexList : exhibits
    if (!container) return []
    return [...container.children]
      .filter((node): node is HTMLElement => node instanceof HTMLElement && node.hasAttribute("data-block-key"))
      .map((el) => ({ el, key: el.getAttribute("data-block-key") ?? "" }))
  }
  const reflow = (update: () => void) => {
    const current = rows()
    if (!current.length) return update()
    flip(current, () => {
      update()
      return true
    })
  }

  return (
    <article class="showcase blocks-showcase">
      <header class="showcase-head" data-agent-hidden>
        <p class="eyebrow">Application Screens &amp; Motion</p>
        <h1 class="showcase-title">
          Blocks<sup>{freeBlocks.length}</sup>
        </h1>
        <p class="showcase-lede">
          Complete interfaces and motion studies, live on the page. Copy any block into React or Solid and watch an agent drive it through the same bridge.
        </p>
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
                  onClick={() => group() !== item && reflow(() => setGroup(item))}
                >
                  {item}
                </button>
              )}
            </For>
          </div>
        </div>
        <div class="showcase-subbar">
          <label class="showcase-filter-input">
            <FilterIcon />
            <input
              type="search"
              aria-label="Search blocks"
              placeholder="Filter blocks…"
              value={query()}
              onInput={(event) => reflow(() => setQuery(event.currentTarget.value))}
            />
            <Show when={query()}>
              <button type="button" class="showcase-clear-btn" aria-label="Clear filter" onClick={() => reflow(() => setQuery(""))}>
                <ClearIcon />
              </button>
            </Show>
          </label>
          <span class="showcase-count" role="status" aria-live="polite">
            {filtered().length} {filtered().length === 1 ? "block" : "blocks"}
          </span>
          <div ref={viewGroup} class="showcase-view" role="group" aria-label="View">
            <span class="nav-indicator showcase-view-indicator" ref={viewIndicator} aria-hidden="true" />
            <button type="button" aria-pressed={view() === "live" ? "true" : "false"} onClick={() => setView("live")}>
              Live
            </button>
            <button type="button" aria-pressed={view() === "index" ? "true" : "false"} onClick={() => setView("index")}>
              Index
            </button>
          </div>
        </div>
      </div>

      <Show
        when={filtered().length}
        fallback={
          <p class="showcase-empty" data-agent-hidden>
            Nothing matches “{query()}”.{" "}
            <button type="button" onClick={() => reflow(() => setQuery(""))}>
              Clear filter
            </button>
          </p>
        }
      >
        <Show when={view() === "live"} fallback={<BlockIndex items={filtered()} list={(el) => (indexList = el)} />}>
          <div class="exhibits" ref={exhibits} data-reveal>
            <For each={filtered()}>{(block) => <Exhibit item={block} mounted={mounted().has(block.name)} register={register} />}</For>
          </div>
        </Show>
      </Show>

      <a class="showcase-next" href="/docs/agents" data-agent-hidden>
        <span class="eyebrow">Next step</span>
        <strong>Agents</strong>
        <span class="muted">How agents read llms.txt, install from the registry, and operate every block.</span>
      </a>
    </article>
  )
}

export { Blocks }
