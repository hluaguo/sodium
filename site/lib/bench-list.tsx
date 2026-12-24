import { createEffect, createMemo, createSignal, For, onSettled, Show } from "solid-js"
import { navigate } from "../router"
import { benchFor, benchItems, type BenchItem } from "./bench"
import { usePageCommands } from "./commands"
import { matchesCollection } from "./discovery"
import { useFilterInput } from "./filter-input"
import { inBasket, toggleBasket } from "./basket"
import { CheckIcon } from "./copy"
import { ArrowLeftIcon, ClearIcon, FilterIcon, PlusIcon } from "./icons"
import { PageTools } from "./page-tools"
import { prefetchComponent } from "./prefetch"
import { groupBy } from "./shelf"
import "./bench.css"

const FOUND = 60

function StepIcon(props: { next?: boolean }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d={props.next ? "m4 6 4 4 4-4" : "m4 10 4-4 4 4"} />
    </svg>
  )
}

export default function BenchList(props: { id: string; preview?: boolean }) {
  let list!: HTMLDivElement
  const [query, setQuery] = createSignal("")
  const bench = createMemo(() => benchFor(props.id))
  const index = () => bench().items.indexOf(bench().item)
  const previous = () => bench().items[index() - 1]
  const next = () => bench().items[index() + 1]
  const found = createMemo(() =>
    query().trim() ? benchItems.filter((item) => matchesCollection(item.text, query())) : undefined,
  )
  const sections = createMemo(() => {
    const matches = found()
    if (matches) return groupBy(matches.slice(0, FOUND), (item) => item.group)
    const { items, narrowed } = bench()
    return narrowed || items.length < 12 ? [{ title: "", items }] : groupBy(items, (item) => item.topic)
  })
  const search = useFilterInput({ noun: "the library", query, setQuery })
  usePageCommands(() => {
    const step = (item: BenchItem | undefined, id: string, label: string, key: string) =>
      item
        ? [
            {
              id,
              label: `${label}: ${item.title}`,
              detail: `The ${id} item in this list`,
              key,
              keywords: [id, "item"],
              run: () => navigate(item.href),
            },
          ]
        : []
    return [...step(previous(), "previous", "Previous", "["), ...step(next(), "next", "Next", "]")]
  })
  const reveal = () => {
    const current = list.querySelector<HTMLElement>('[aria-current="page"]')
    if (!current) return
    const box = current.getBoundingClientRect()
    const view = list.getBoundingClientRect()
    if (box.top < view.top + 32 || box.bottom > view.bottom - 32) list.scrollTop += box.top - view.top - view.height / 3
  }
  onSettled(reveal)
  createEffect(
    () => [props.id, query()] as const,
    () => {
      requestAnimationFrame(reveal)
    },
  )
  const walk = (event: KeyboardEvent) => {
    const down = event.key === "ArrowDown"
    if (!down && event.key !== "ArrowUp") return
    const links = [...list.querySelectorAll<HTMLElement>("a")]
    const at = links.indexOf(document.activeElement as HTMLElement)
    const target = links[at + (down ? 1 : -1)]
    if (!target) return
    event.preventDefault()
    target.focus()
  }
  const warm = (item: BenchItem) => {
    if (item.group !== "Frames") prefetchComponent(item.name)
  }
  const Step = (step: { item?: BenchItem; label: string; next?: boolean }) => (
    <Show
      when={step.item}
      fallback={
        <span class="bench-step" aria-hidden="true">
          <StepIcon next={step.next} />
        </span>
      }
    >
      {(item) => (
        <a
          class="bench-step"
          href={item().href}
          aria-label={`${step.label}: ${item().title}`}
          title={item().title}
          onPointerEnter={() => warm(item())}
        >
          <StepIcon next={step.next} />
        </a>
      )}
    </Show>
  )
  const back = (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    navigate(bench().back, true)
  }
  const title = () => bench().item.title
  const added = () => inBasket(props.id)
  return (
    <>
      <PageTools mark={() => document.querySelector(".bench > .main h1")}>
        <a class="bar-title" href={bench().back} aria-label={`Back from ${title()}`} data-dot onClick={back}>
          <ArrowLeftIcon />
          <span>{title()}</span>
        </a>
        <Step item={previous()} label="Previous" />
        <Step item={next()} label="Next" next />
        <button
          type="button"
          class="bar-add"
          aria-label={`Add ${title()} to basket`}
          aria-pressed={added() ? "true" : "false"}
          onClick={() =>
            toggleBasket(
              props.id,
              document.querySelector(".bench-work .stage, .bench-work > *, .bench .frames-site canvas"),
            )
          }
        >
          {added() ? <CheckIcon /> : <PlusIcon />}
          <span>{added() ? "Added" : "Add"}</span>
        </button>
      </PageTools>
      <nav class="bench-list" aria-label="Library items" data-agent-hidden>
        <div class="bench-top">
          <a class="bench-back" href={bench().back} onClick={back}>
            <ArrowLeftIcon />
            {bench().narrowed ? "Results" : "Library"}
          </a>
          <span class="bench-place">
            {index() + 1} / {bench().items.length}
          </span>
          <Step item={previous()} label="Previous" />
          <Step item={next()} label="Next" next />
        </div>
        <div class="bench-find">
          <FilterIcon />
          <input
            ref={(el) => search.filterRef(el)}
            type="search"
            aria-label="Find in the library"
            aria-keyshortcuts="/"
            placeholder="Find anything"
            autocomplete="off"
            value={query()}
            onInput={(event) => setQuery(event.currentTarget.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                const first = found()?.[0]
                if (first) navigate(first.href)
              } else if (event.key === "ArrowDown") walk(event)
              else search.onFilterKeyDown(event)
            }}
          />
          <Show when={query()}>
            <button type="button" aria-label="Clear" onClick={() => setQuery("")}>
              <ClearIcon />
            </button>
          </Show>
        </div>
        <div class="bench-items" ref={list} onKeyDown={walk}>
          <For each={props.preview ? [] : sections()} keyed={(section) => section.title}>
            {(section) => (
              <section>
                <Show when={section().title}>
                  <h2 data-toc-skip>{section().title}</h2>
                </Show>
                <For each={section().items}>
                  {(item) => (
                    <a
                      href={item.href}
                      aria-current={item.id === props.id ? "page" : undefined}
                      onPointerEnter={() => warm(item)}
                      onFocus={() => warm(item)}
                    >
                      {item.title}
                    </a>
                  )}
                </For>
              </section>
            )}
          </For>
          <Show when={found()?.length === 0}>
            <p>Nothing matches “{query().trim()}”.</p>
          </Show>
        </div>
      </nav>
    </>
  )
}
