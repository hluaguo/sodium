import { createEffect, createMemo, createSignal, createUniqueId, For, Show } from "solid-js"
import { AnimatedNumber } from "./animated-number"
import { Avatar, AvatarFallback, AvatarImage } from "./avatar"
import { Button } from "./button"
import { Checkbox, CheckboxGroup } from "./checkbox"
import { Input, InputClear, InputGroup } from "./input"
import { StatusGlyph } from "./status-glyph"
import { Toggle, ToggleGroup } from "./toggle"
import {
  inboxCompleted,
  inboxCounts,
  inboxFilters,
  inboxInitials,
  inboxMatches,
  inboxNextActive,
  inboxParagraphs,
  inboxPriority,
  inboxPriorityLabel,
  inboxSnippet,
  inboxSort,
  inboxTime,
  inboxListKey,
  type InboxAction,
  type InboxFilter,
  type InboxItem,
  type InboxTriageProps,
} from "@/lib/sodium-inbox-triage"
import "./inbox-triage.css"

export type {
  InboxAction,
  InboxCompleteDetails,
  InboxFilter,
  InboxItem,
  InboxPriority,
  InboxTriageProps,
} from "@/lib/sodium-inbox-triage"

function controlled<T>(value: () => T | undefined, initial: () => T, onChange: () => ((value: T) => void) | undefined) {
  const [inner, setInner] = createSignal<T>(initial)
  const get = () => {
    const outer = value()
    return outer === undefined ? inner() : outer
  }
  const set = (next: T) => {
    if (value() === undefined) setInner(() => next)
    onChange()?.(next)
  }
  return [get, set] as const
}

export function InboxTriage(props: InboxTriageProps) {
  const id = createUniqueId()
  const [overrides, setOverrides] = createSignal<Record<string, boolean>>({})
  const [query, setQuery] = createSignal("")
  const [view, setView] = createSignal<"list" | "detail">("list")
  const [navigated, setNavigated] = createSignal(false)
  const [announcement, setAnnouncement] = createSignal("")
  const [filter, setFilter] = controlled<InboxFilter>(
    () => props.filter,
    () => props.defaultFilter ?? "open",
    () => props.onFilterChange,
  )
  const [active, setActive] = controlled<string | null>(
    () => props.active,
    () => props.defaultActive ?? null,
    () => props.onActiveChange,
  )
  const [selected, setSelected] = controlled<string[]>(
    () => props.selected,
    () => props.defaultSelected ?? [],
    () => props.onSelectedChange,
  )
  let list: HTMLUListElement | undefined

  const done = createMemo(() => inboxCompleted(props.items, props.completed, overrides()))
  const sorted = createMemo(() => inboxSort(props.items, props.sort))
  const visibleFor = (completed: Set<string>, view = filter()) =>
    sorted().filter((item) => inboxMatches(item, view, completed, query()))
  const visible = createMemo(() => visibleFor(done()))
  const visibleIds = createMemo(() => visible().map((item) => item.id))
  const counts = createMemo(() => inboxCounts(props.items, done(), query()))
  const current = createMemo(() => visible().find((item) => item.id === active()) ?? visible()[0])
  const checked = createMemo(() => selected().filter((value) => visibleIds().includes(value)))
  const checkedOpen = () => checked().filter((value) => !done().has(value))
  const checkedDone = () => checked().filter((value) => done().has(value))

  const focusRow = (target: string | null, part = "open") =>
    requestAnimationFrame(() => {
      if (!target || !list) return
      list.querySelector<HTMLElement>(`[data-id="${CSS.escape(target)}"] [data-sd-inbox-${part}]`)?.focus()
    })

  const focusPart = (selector: string) =>
    requestAnimationFrame(() => {
      list?.closest("[data-slot='inbox-triage']")?.querySelector<HTMLElement>(selector)?.focus()
    })

  createEffect(
    () => view() === "detail" && visible().length === 0,
    (empty) => {
      if (!empty) return
      setNavigated(true)
      setView("list")
      focusPart("[aria-label='Search messages']")
    },
  )

  function open(target: string, show: boolean) {
    if (target !== current()?.id) setActive(target)
    if (show) {
      setNavigated(true)
      setView("detail")
      focusPart("[data-sd-inbox-back]")
    }
  }

  function complete(ids: string[], value: boolean) {
    const before = visibleIds()
    const now = done()
    const changed = ids.filter((item) => now.has(item) !== value)
    if (!changed.length) return
    const next = new Set(now)
    for (const item of changed) {
      if (value) next.add(item)
      else next.delete(item)
    }
    const after = visibleFor(next).map((item) => item.id)
    const activeElement = list?.ownerDocument.activeElement
    const focused = activeElement?.closest<HTMLElement>("[data-slot='inbox-triage-item']")?.dataset.id

    const shown = current()?.id ?? null
    if (props.completed === undefined)
      setOverrides((old) => ({ ...old, ...Object.fromEntries(changed.map((item) => [item, value])) }))
    props.onCompletedChange?.(
      props.items.filter((item) => next.has(item.id)).map((item) => item.id),
      { ids: changed, reason: value ? "complete" : "reopen" },
    )
    if (checked().some((item) => changed.includes(item)))
      setSelected(selected().filter((item) => !changed.includes(item)))

    if (shown && !after.includes(shown)) setActive(inboxNextActive(before, after, shown))
    if (!after.length) {
      setNavigated(true)
      setView("list")
      focusPart("[aria-label='Search messages']")
    } else if (focused && !after.includes(focused)) focusRow(inboxNextActive(before, after, focused))
    else if (activeElement?.closest("[data-slot='inbox-triage-bulk']"))
      focusPart("[data-slot='inbox-triage-bulk'] [data-slot='checkbox']")
    else if (activeElement?.closest("[data-sd-inbox-preview]")) focusPart("[data-sd-inbox-complete]")

    const subject =
      changed.length === 1 ? props.items.find((item) => item.id === changed[0])?.subject : `${changed.length} messages`
    setAnnouncement(`${value ? "Done" : "Reopened"}: ${subject}`)
  }

  async function run(item: InboxItem, action: InboxAction) {
    await props.onAction?.(item, action)
    if (action.completes) complete([item.id], true)
    else setAnnouncement(`${action.label}: ${item.subject}`)
  }

  function back() {
    const target = current()?.id ?? null
    setNavigated(true)
    setView("list")
    if (target) focusRow(target)
    else focusPart("[aria-label='Search messages']")
  }

  function onListKeyDown(event: KeyboardEvent) {
    const target = inboxListKey(event, list)
    if (!target) return
    event.preventDefault()
    target.focus()
    const row = target.closest<HTMLElement>("[data-slot='inbox-triage-item']")?.dataset.id
    if (row) open(row, false)
  }

  return (
    <section
      data-slot="inbox-triage"
      data-sodium-block=""
      data-view={view()}
      data-navigated={navigated() ? "" : undefined}
      aria-labelledby={`${id}-title`}
    >
      <header data-slot="inbox-triage-header">
        <div data-slot="inbox-triage-heading">
          <h2 id={`${id}-title`} data-slot="inbox-triage-title">
            {props.label ?? "Inbox"}
          </h2>
          <span data-slot="inbox-triage-count">
            <AnimatedNumber value={counts().open} label="Open messages" /> open
          </span>
        </div>
        <InputGroup data-sd-inbox-search="">
          <svg
            data-sd-inbox-search-icon=""
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            aria-hidden="true"
          >
            <circle cx="7" cy="7" r="4.25" />
            <path d="m10.25 10.25 3 3" />
          </svg>
          <Input
            type="search"
            size="sm"
            aria-label="Search messages"
            placeholder="Search"
            value={query()}
            onValueChange={setQuery}
          />
          <InputClear aria-label="Clear search" />
        </InputGroup>
      </header>

      <ToggleGroup
        data-sd-inbox-filters=""
        variant="ghost"
        size="sm"
        aria-label="Show messages"
        deselectable={false}
        value={[filter()]}
        onValueChange={(value) => {
          if (value[0]) setFilter(value[0] as InboxFilter)
        }}
      >
        <For each={inboxFilters}>
          {(option) => (
            <Toggle value={option.value} size="sm">
              {option.label}
              <span data-sd-inbox-filter-count="">{counts()[option.value]}</span>
            </Toggle>
          )}
        </For>
      </ToggleGroup>

      <div data-slot="inbox-triage-body">
        <CheckboxGroup
          data-sd-inbox-list=""
          aria-label="Messages"
          value={checked()}
          allValues={visibleIds()}
          onValueChange={setSelected}
        >
          <div data-slot="inbox-triage-bulk" data-active={checked().length ? "" : undefined}>
            <Checkbox parent aria-label="Select all shown" disabled={!visible().length} />
            <span data-sd-inbox-selection="">
              {checked().length
                ? `${checked().length} selected`
                : `${visible().length} ${visible().length === 1 ? "message" : "messages"}`}
            </span>
            <Show when={checkedDone().length}>
              <Button size="sm" variant="ghost" onClick={() => complete(checkedDone(), false)}>
                Reopen
              </Button>
            </Show>
            <Show when={checkedOpen().length}>
              <Button size="sm" variant="secondary" onClick={() => complete(checkedOpen(), true)}>
                Mark done
              </Button>
            </Show>
          </div>
          <ul ref={list} data-slot="inbox-triage-items" onKeyDown={onListKeyDown}>
            <For
              each={visible()}
              fallback={
                <li data-slot="inbox-triage-empty">
                  {filter() === "open" && !query() ? "All caught up" : "No messages"}
                </li>
              }
            >
              {(item) => {
                const isDone = () => done().has(item.id)
                const isActive = () => current()?.id === item.id
                const time = () => inboxTime(item.receivedAt, props.now, props.locale)
                return (
                  <li
                    data-slot="inbox-triage-item"
                    data-id={item.id}
                    data-priority={inboxPriority(item)}
                    data-done={isDone() ? "" : undefined}
                    data-active={isActive() ? "" : undefined}
                    data-checked={checked().includes(item.id) ? "" : undefined}
                  >
                    <Checkbox value={item.id} aria-label={`Select: ${item.subject}`} />
                    <Button
                      data-sd-inbox-open=""
                      variant="ghost"
                      aria-label={item.subject}
                      aria-describedby={`${id}-${item.id}`}
                      aria-current={isActive() ? "true" : undefined}
                      onClick={() => open(item.id, true)}
                    >
                      <span data-sd-inbox-line="">
                        <span data-sd-inbox-mark="" aria-hidden="true">
                          <Show when={isDone()} fallback={<span data-sd-inbox-dot="" />}>
                            <StatusGlyph status="complete" />
                          </Show>
                        </span>
                        <span data-sd-inbox-from="">{item.from}</span>
                        <time data-sd-inbox-time="" datetime={time().iso}>
                          {time().short}
                        </time>
                      </span>
                      <span data-sd-inbox-subject="">{item.subject}</span>
                      <span data-sd-inbox-snippet="">{inboxSnippet(item)}</span>
                      <span data-sd-inbox-sr="" id={`${id}-${item.id}`}>
                        {[item.from, inboxPriorityLabel[inboxPriority(item)], isDone() ? "Done" : "", time().long]
                          .filter(Boolean)
                          .join(", ")}
                      </span>
                    </Button>
                    <Button
                      data-sd-inbox-done=""
                      variant="ghost"
                      size="icon"
                      aria-label={`${isDone() ? "Reopen" : "Mark done"}: ${item.subject}`}
                      onClick={() => complete([item.id], !isDone())}
                    >
                      <Show
                        when={isDone()}
                        fallback={
                          <svg
                            viewBox="0 0 16 16"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="1.5"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            aria-hidden="true"
                          >
                            <path d="m3.5 8.5 3 3 6-7" />
                          </svg>
                        }
                      >
                        <svg
                          viewBox="0 0 16 16"
                          fill="none"
                          stroke="currentColor"
                          stroke-width="1.5"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M5.5 4 3 6.5 5.5 9" />
                          <path d="M3 6.5h6.5a3.5 3.5 0 0 1 0 7H7" />
                        </svg>
                      </Show>
                    </Button>
                  </li>
                )
              }}
            </For>
          </ul>
        </CheckboxGroup>

        <article data-slot="inbox-triage-preview" aria-label="Message">
          <Button data-sd-inbox-back="" variant="ghost" size="sm" aria-label="Back to messages" onClick={back}>
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M10 3.5 5.5 8l4.5 4.5" />
            </svg>
            Messages
          </Button>
          <Show when={current()} keyed fallback={<p data-slot="inbox-triage-empty">No message selected</p>}>
            {(item) => {
              const isDone = () => done().has(item.id)
              const time = () => inboxTime(item.receivedAt, props.now, props.locale)
              return (
                <div data-sd-inbox-preview="" data-priority={inboxPriority(item)} data-done={isDone() ? "" : undefined}>
                  <div data-sd-inbox-preview-bar="">
                    <span data-sd-inbox-priority="">
                      <Show when={isDone()} fallback={<span data-sd-inbox-dot="" aria-hidden="true" />}>
                        <StatusGlyph status="complete" />
                      </Show>
                      {isDone() ? "Done" : inboxPriorityLabel[inboxPriority(item)]}
                    </span>
                  </div>
                  <h3 data-sd-inbox-preview-subject="">{item.subject}</h3>
                  <div data-sd-inbox-preview-meta="">
                    <Avatar size="sm">
                      <Show when={item.avatar}>
                        <AvatarImage src={item.avatar} alt="" />
                      </Show>
                      <AvatarFallback>{inboxInitials(item.from)}</AvatarFallback>
                    </Avatar>
                    <span data-sd-inbox-preview-from="">{item.from}</span>
                    <time datetime={time().iso}>{time().long}</time>
                  </div>
                  <Show when={item.tags?.length}>
                    <ul data-sd-inbox-tags="" aria-label="Tags">
                      <For each={item.tags}>{(tag) => <li>{tag}</li>}</For>
                    </ul>
                  </Show>
                  <div data-sd-inbox-preview-body="">
                    <For each={inboxParagraphs(item)}>{(paragraph) => <p>{paragraph}</p>}</For>
                  </div>
                  <div data-sd-inbox-preview-actions="">
                    <For each={isDone() ? [] : (item.actions ?? [])}>
                      {(action, index) => (
                        <Button
                          size="sm"
                          variant={action.tone === "danger" ? "danger" : index() === 0 ? "primary" : "outline"}
                          onClick={() => run(item, action)}
                        >
                          {action.label}
                        </Button>
                      )}
                    </For>
                    <Button
                      data-sd-inbox-complete=""
                      size="sm"
                      variant={isDone() || !item.actions?.length ? "primary" : "ghost"}
                      onClick={() => complete([item.id], !isDone())}
                    >
                      {isDone() ? "Reopen" : "Mark done"}
                    </Button>
                  </div>
                </div>
              )
            }}
          </Show>
        </article>
      </div>
      <span data-sd-inbox-sr="" role="status" aria-live="polite">
        {announcement()}
      </span>
    </section>
  )
}
