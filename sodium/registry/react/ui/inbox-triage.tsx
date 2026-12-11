"use client"
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react"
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

function useControlled<T>(value: T | undefined, initial: T, onChange: ((value: T) => void) | undefined) {
  const [inner, setInner] = useState<T>(initial)
  const get = value === undefined ? inner : value
  const set = (next: T) => {
    if (value === undefined) setInner(() => next)
    onChange?.(next)
  }
  return [get, set] as const
}

const check = (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
)
const undo = (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M5.5 4 3 6.5 5.5 9" />
    <path d="M3 6.5h6.5a3.5 3.5 0 0 1 0 7H7" />
  </svg>
)

export function InboxTriage(props: InboxTriageProps) {
  const id = useId()
  const [overrides, setOverrides] = useState<Record<string, boolean>>({})
  const [query, setQuery] = useState("")
  const [view, setView] = useState<"list" | "detail">("list")
  const [navigated, setNavigated] = useState(false)
  const [announcement, setAnnouncement] = useState("")
  const [filter, setFilter] = useControlled<InboxFilter>(
    props.filter,
    props.defaultFilter ?? "open",
    props.onFilterChange,
  )
  const [active, setActive] = useControlled<string | null>(
    props.active,
    props.defaultActive ?? null,
    props.onActiveChange,
  )
  const [selected, setSelected] = useControlled<string[]>(
    props.selected,
    props.defaultSelected ?? [],
    props.onSelectedChange,
  )
  const list = useRef<HTMLUListElement>(null)

  const done = useMemo(
    () => inboxCompleted(props.items, props.completed, overrides),
    [props.items, props.completed, overrides],
  )
  const sorted = useMemo(() => inboxSort(props.items, props.sort), [props.items, props.sort])
  const visibleFor = (completed: Set<string>) => sorted.filter((item) => inboxMatches(item, filter, completed, query))
  const visible = visibleFor(done)
  const visibleIds = visible.map((item) => item.id)
  const counts = inboxCounts(props.items, done, query)
  const current = visible.find((item) => item.id === active) ?? visible[0]
  const checked = selected.filter((value) => visibleIds.includes(value))
  const checkedOpen = checked.filter((value) => !done.has(value))
  const checkedDone = checked.filter((value) => done.has(value))

  const focusRow = (target: string | null, part = "open") =>
    requestAnimationFrame(() => {
      if (!target || !list.current) return
      list.current.querySelector<HTMLElement>(`[data-id="${CSS.escape(target)}"] [data-sd-inbox-${part}]`)?.focus()
    })

  const focusPart = (selector: string) =>
    requestAnimationFrame(() => {
      list.current?.closest("[data-slot='inbox-triage']")?.querySelector<HTMLElement>(selector)?.focus()
    })

  useEffect(() => {
    if (view !== "detail" || visible.length) return
    setNavigated(true)
    setView("list")
    focusPart("[aria-label='Search messages']")
  }, [view, visible.length])

  function open(target: string, show: boolean) {
    if (target !== current?.id) setActive(target)
    if (show) {
      setNavigated(true)
      setView("detail")
      focusPart("[data-sd-inbox-back]")
    }
  }

  function complete(ids: string[], value: boolean) {
    const before = visibleIds
    const changed = ids.filter((item) => done.has(item) !== value)
    if (!changed.length) return
    const next = new Set(done)
    for (const item of changed) {
      if (value) next.add(item)
      else next.delete(item)
    }
    const after = visibleFor(next).map((item) => item.id)
    const activeElement = list.current?.ownerDocument.activeElement
    const focused = activeElement?.closest<HTMLElement>("[data-slot='inbox-triage-item']")?.dataset.id

    const shown = current?.id ?? null
    if (props.completed === undefined)
      setOverrides((old) => ({ ...old, ...Object.fromEntries(changed.map((item) => [item, value])) }))
    props.onCompletedChange?.(
      props.items.filter((item) => next.has(item.id)).map((item) => item.id),
      { ids: changed, reason: value ? "complete" : "reopen" },
    )
    if (checked.some((item) => changed.includes(item))) setSelected(selected.filter((item) => !changed.includes(item)))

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
    const target = current?.id ?? null
    setNavigated(true)
    setView("list")
    if (target) focusRow(target)
    else focusPart("[aria-label='Search messages']")
  }

  function onListKeyDown(event: KeyboardEvent<HTMLUListElement>) {
    const target = inboxListKey(event.nativeEvent, list.current)
    if (!target) return
    event.preventDefault()
    target.focus()
    const row = target.closest<HTMLElement>("[data-slot='inbox-triage-item']")?.dataset.id
    if (row) open(row, false)
  }

  const previewDone = current ? done.has(current.id) : false
  const previewTime = current ? inboxTime(current.receivedAt, props.now, props.locale) : null

  return (
    <section
      data-slot="inbox-triage"
      data-sodium-block=""
      data-view={view}
      data-navigated={navigated ? "" : undefined}
      aria-labelledby={`${id}-title`}
    >
      <header data-slot="inbox-triage-header">
        <div data-slot="inbox-triage-heading">
          <h2 id={`${id}-title`} data-slot="inbox-triage-title">
            {props.label ?? "Inbox"}
          </h2>
          <span data-slot="inbox-triage-count">
            <AnimatedNumber value={counts.open} label="Open messages" /> open
          </span>
        </div>
        <InputGroup data-sd-inbox-search="">
          <svg
            data-sd-inbox-search-icon=""
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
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
            value={query}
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
        value={[filter]}
        onValueChange={(value) => {
          if (value[0]) setFilter(value[0] as InboxFilter)
        }}
      >
        {inboxFilters.map((option) => (
          <Toggle key={option.value} value={option.value} size="sm">
            {option.label}
            <span data-sd-inbox-filter-count="">{counts[option.value]}</span>
          </Toggle>
        ))}
      </ToggleGroup>

      <div data-slot="inbox-triage-body">
        <CheckboxGroup
          data-sd-inbox-list=""
          aria-label="Messages"
          value={checked}
          allValues={visibleIds}
          onValueChange={setSelected}
        >
          <div data-slot="inbox-triage-bulk" data-active={checked.length ? "" : undefined}>
            <Checkbox parent aria-label="Select all shown" disabled={!visible.length} />
            <span data-sd-inbox-selection="">
              {checked.length
                ? `${checked.length} selected`
                : `${visible.length} ${visible.length === 1 ? "message" : "messages"}`}
            </span>
            {checkedDone.length ? (
              <Button size="sm" variant="ghost" onClick={() => complete(checkedDone, false)}>
                Reopen
              </Button>
            ) : null}
            {checkedOpen.length ? (
              <Button size="sm" variant="secondary" onClick={() => complete(checkedOpen, true)}>
                Mark done
              </Button>
            ) : null}
          </div>
          <ul ref={list} data-slot="inbox-triage-items" onKeyDown={onListKeyDown}>
            {visible.length ? (
              visible.map((item) => {
                const isDone = done.has(item.id)
                const isActive = current?.id === item.id
                const time = inboxTime(item.receivedAt, props.now, props.locale)
                return (
                  <li
                    key={item.id}
                    data-slot="inbox-triage-item"
                    data-id={item.id}
                    data-priority={inboxPriority(item)}
                    data-done={isDone ? "" : undefined}
                    data-active={isActive ? "" : undefined}
                    data-checked={checked.includes(item.id) ? "" : undefined}
                  >
                    <Checkbox value={item.id} aria-label={`Select: ${item.subject}`} />
                    <Button
                      data-sd-inbox-open=""
                      variant="ghost"
                      aria-label={item.subject}
                      aria-describedby={`${id}-${item.id}`}
                      aria-current={isActive ? "true" : undefined}
                      onClick={() => open(item.id, true)}
                    >
                      <span data-sd-inbox-line="">
                        <span data-sd-inbox-mark="" aria-hidden="true">
                          {isDone ? <StatusGlyph status="complete" /> : <span data-sd-inbox-dot="" />}
                        </span>
                        <span data-sd-inbox-from="">{item.from}</span>
                        <time data-sd-inbox-time="" dateTime={time.iso}>
                          {time.short}
                        </time>
                      </span>
                      <span data-sd-inbox-subject="">{item.subject}</span>
                      <span data-sd-inbox-snippet="">{inboxSnippet(item)}</span>
                      <span data-sd-inbox-sr="" id={`${id}-${item.id}`}>
                        {[item.from, inboxPriorityLabel[inboxPriority(item)], isDone ? "Done" : "", time.long]
                          .filter(Boolean)
                          .join(", ")}
                      </span>
                    </Button>
                    <Button
                      data-sd-inbox-done=""
                      variant="ghost"
                      size="icon"
                      aria-label={`${isDone ? "Reopen" : "Mark done"}: ${item.subject}`}
                      onClick={() => complete([item.id], !isDone)}
                    >
                      {isDone ? undo : check}
                    </Button>
                  </li>
                )
              })
            ) : (
              <li data-slot="inbox-triage-empty">{filter === "open" && !query ? "All caught up" : "No messages"}</li>
            )}
          </ul>
        </CheckboxGroup>

        <article data-slot="inbox-triage-preview" aria-label="Message">
          <Button data-sd-inbox-back="" variant="ghost" size="sm" aria-label="Back to messages" onClick={back}>
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M10 3.5 5.5 8l4.5 4.5" />
            </svg>
            Messages
          </Button>
          {current && previewTime ? (
            <div
              key={current.id}
              data-sd-inbox-preview=""
              data-priority={inboxPriority(current)}
              data-done={previewDone ? "" : undefined}
            >
              <div data-sd-inbox-preview-bar="">
                <span data-sd-inbox-priority="">
                  {previewDone ? <StatusGlyph status="complete" /> : <span data-sd-inbox-dot="" aria-hidden="true" />}
                  {previewDone ? "Done" : inboxPriorityLabel[inboxPriority(current)]}
                </span>
              </div>
              <h3 data-sd-inbox-preview-subject="">{current.subject}</h3>
              <div data-sd-inbox-preview-meta="">
                <Avatar size="sm">
                  {current.avatar ? <AvatarImage src={current.avatar} alt="" /> : null}
                  <AvatarFallback>{inboxInitials(current.from)}</AvatarFallback>
                </Avatar>
                <span data-sd-inbox-preview-from="">{current.from}</span>
                <time dateTime={previewTime.iso}>{previewTime.long}</time>
              </div>
              {current.tags?.length ? (
                <ul data-sd-inbox-tags="" aria-label="Tags">
                  {current.tags.map((tag) => (
                    <li key={tag}>{tag}</li>
                  ))}
                </ul>
              ) : null}
              <div data-sd-inbox-preview-body="">
                {inboxParagraphs(current).map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
              <div data-sd-inbox-preview-actions="">
                {(previewDone ? [] : (current.actions ?? [])).map((action, index) => (
                  <Button
                    key={action.id}
                    size="sm"
                    variant={action.tone === "danger" ? "danger" : index === 0 ? "primary" : "outline"}
                    onClick={() => run(current, action)}
                  >
                    {action.label}
                  </Button>
                ))}
                <Button
                  data-sd-inbox-complete=""
                  size="sm"
                  variant={previewDone || !current.actions?.length ? "primary" : "ghost"}
                  onClick={() => complete([current.id], !previewDone)}
                >
                  {previewDone ? "Reopen" : "Mark done"}
                </Button>
              </div>
            </div>
          ) : (
            <p data-slot="inbox-triage-empty">No message selected</p>
          )}
        </article>
      </div>
      <span data-sd-inbox-sr="" role="status" aria-live="polite">
        {announcement}
      </span>
    </section>
  )
}
