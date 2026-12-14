import { createMemo, createSignal, For, Show } from "solid-js"
import { flipKeyed } from "@/lib/sodium-flip"
import { scheduleDays, scheduleSummary } from "@/lib/sodium-schedule"
import { agendaRows, agendaSelection, keepBookmarkFocus, type SessionAgendaProps } from "@/lib/sodium-session-agenda"
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "./collapsible"
import { Input, InputClear, InputGroup } from "./input"
import { Toggle } from "./toggle"
import "./session-agenda.css"

export type { AgendaSession, SessionAgendaProps } from "@/lib/sodium-session-agenda"

function Bookmark() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M3.5 2h9v12L8 11l-4.5 3z" />
    </svg>
  )
}

function SessionDetails(props: {
  title: string
  label: string
  description?: string
  info: string
  conflict: boolean
}) {
  const warning = "Overlaps a saved session"
  const summary = () => (
    <span data-sd-session-summary="">
      <strong>{props.title}</strong>
      <Show when={props.info}>
        <span>{props.info}</span>
      </Show>
      <Show when={props.conflict}>
        <span data-sd-session-conflict="">{warning}</span>
      </Show>
    </span>
  )
  return (
    <Show when={props.description} fallback={summary()}>
      <Collapsible>
        <CollapsibleTrigger
          aria-label={"Details for " + props.label}
          aria-description={[props.info, props.conflict && warning].filter(Boolean).join(". ") || undefined}
        >
          {summary()}
        </CollapsibleTrigger>
        <CollapsiblePanel>{props.description}</CollapsiblePanel>
      </Collapsible>
    </Show>
  )
}

export function SessionAgenda(props: SessionAgendaProps) {
  const [query, setQuery] = createSignal("")
  const [onlySaved, setOnlySaved] = createSignal(false)
  const [local, setLocal] = createSignal<readonly string[]>(() => props.defaultSaved ?? [])
  const days = createMemo(() => scheduleDays(props.sessions, props))
  const summary = createMemo(() => scheduleSummary(props.sessions, props.saved ?? local()))
  const saved = createMemo(() => new Set(summary().entries.map((item) => item.id)))
  const rows = createMemo(() => agendaRows(days(), saved(), query(), onlySaved(), props.date))
  let list!: HTMLDivElement

  const filter = (update: () => void) =>
    flipKeyed(list, "[data-sd-session]", "data-sd-session", () => {
      update()
      return true
    })
  const save = (id: string, pressed: boolean) => {
    const next = agendaSelection(saved(), id, pressed)
    const update = () => {
      if (props.saved === undefined) setLocal(next)
      props.onSavedChange?.(next)
    }
    if (onlySaved()) {
      keepBookmarkFocus(list)
      filter(update)
    } else update()
  }

  return (
    <section data-slot="session-agenda" aria-label={props.title ?? "Sessions"}>
      <header data-slot="session-agenda-header">
        <h2 data-slot="session-agenda-title">{props.title ?? "Sessions"}</h2>
        <Toggle
          size="sm"
          data-sd-only-saved=""
          aria-label="Saved sessions only"
          pressed={onlySaved()}
          onPressedChange={(next) => filter(() => setOnlySaved(next))}
        >
          <Bookmark />
          Saved {saved().size}
        </Toggle>
      </header>
      <InputGroup>
        <Input
          type="search"
          placeholder="Search sessions"
          aria-label="Search sessions"
          value={query()}
          onValueChange={(next) => filter(() => setQuery(next))}
        />
        <InputClear aria-label="Clear session search" />
      </InputGroup>
      <div data-sd-agenda-list="" ref={list}>
        <For
          each={rows()}
          keyed={(row) => row.item.id}
          fallback={
            <p data-sd-agenda-empty="" role="status">
              {onlySaved() && !saved().size ? "No sessions saved yet." : "No matching sessions."}
            </p>
          }
        >
          {(row) => (
            <div data-sd-agenda-entry="">
              <Show when={row().first}>
                <h3 data-slot="session-agenda-day">
                  <time datetime={row().start.date}>{row().start.label}</time>
                </h3>
              </Show>
              <article data-sd-session={row().item.id} aria-label={row().label}>
                <div data-sd-session-time="">
                  <time datetime={row().start.datetime}>{row().start.time}</time>
                  <time datetime={row().end.datetime}>
                    {row().end.date === row().start.date ? "" : row().end.label + " "}
                    {row().end.time}
                  </time>
                </div>
                <SessionDetails
                  title={row().item.title}
                  description={row().item.description}
                  label={row().label}
                  info={row().info}
                  conflict={summary().overlaps.has(row().item.id)}
                />
                <Toggle
                  data-sd-bookmark=""
                  aria-label={"Save " + row().label}
                  pressed={saved().has(row().item.id)}
                  disabled={props.saved !== undefined && !props.onSavedChange}
                  onPressedChange={(pressed) => save(row().item.id, pressed)}
                >
                  <Bookmark />
                </Toggle>
              </article>
            </div>
          )}
        </For>
      </div>
    </section>
  )
}
