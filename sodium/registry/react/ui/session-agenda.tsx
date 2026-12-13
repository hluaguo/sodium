"use client"
import { useMemo, useRef, useState } from "react"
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
      strokeWidth="1.5"
      strokeLinejoin="round"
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
  const summary = (
    <span data-sd-session-summary="">
      <strong>{props.title}</strong>
      {props.info && <span>{props.info}</span>}
      {props.conflict && <span data-sd-session-conflict="">{warning}</span>}
    </span>
  )
  if (!props.description) return summary
  return (
    <Collapsible>
      <CollapsibleTrigger
        aria-label={"Details for " + props.label}
        aria-description={[props.info, props.conflict && warning].filter(Boolean).join(". ") || undefined}
      >
        {summary}
      </CollapsibleTrigger>
      <CollapsiblePanel>{props.description}</CollapsiblePanel>
    </Collapsible>
  )
}

export function SessionAgenda(props: SessionAgendaProps) {
  const { sessions, locale, hour12, timeZone } = props
  const [query, setQuery] = useState("")
  const [onlySaved, setOnlySaved] = useState(false)
  const [local, setLocal] = useState<readonly string[]>(props.defaultSaved ?? [])
  const days = useMemo(() => scheduleDays(sessions, { timeZone, hour12, locale }), [sessions, timeZone, hour12, locale])
  const summary = useMemo(() => scheduleSummary(sessions, props.saved ?? local), [sessions, props.saved, local])
  const saved = new Set(summary.entries.map((item) => item.id))
  const rows = agendaRows(days, saved, query, onlySaved, props.date)
  const list = useRef<HTMLDivElement>(null)

  const filter = (update: () => void) =>
    flipKeyed(list.current, "[data-sd-session]", "data-sd-session", () => {
      update()
      return true
    })
  const save = (id: string, pressed: boolean) => {
    const next = agendaSelection(saved, id, pressed)
    const update = () => {
      if (props.saved === undefined) setLocal(next)
      props.onSavedChange?.(next)
    }
    if (onlySaved) {
      keepBookmarkFocus(list.current)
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
          pressed={onlySaved}
          onPressedChange={(next) => filter(() => setOnlySaved(next))}
        >
          <Bookmark />
          Saved {saved.size}
        </Toggle>
      </header>
      <InputGroup>
        <Input
          type="search"
          placeholder="Search sessions"
          aria-label="Search sessions"
          value={query}
          onValueChange={(next) => filter(() => setQuery(next))}
        />
        <InputClear aria-label="Clear session search" />
      </InputGroup>
      <div data-sd-agenda-list="" ref={list}>
        {!rows.length && (
          <p data-sd-agenda-empty="" role="status">
            {onlySaved && !saved.size ? "No sessions saved yet." : "No matching sessions."}
          </p>
        )}
        {rows.map((row) => (
          <div key={row.item.id} data-sd-agenda-entry="">
            {row.first && (
              <h3 data-slot="session-agenda-day">
                <time dateTime={row.start.date}>{row.start.label}</time>
              </h3>
            )}
            <article data-sd-session={row.item.id} aria-label={row.label}>
              <div data-sd-session-time="">
                <time dateTime={row.start.datetime}>{row.start.time}</time>
                <time dateTime={row.end.datetime}>
                  {row.end.date === row.start.date ? "" : row.end.label + " "}
                  {row.end.time}
                </time>
              </div>
              <SessionDetails
                title={row.item.title}
                description={row.item.description}
                label={row.label}
                info={row.info}
                conflict={summary.overlaps.has(row.item.id)}
              />
              <Toggle
                data-sd-bookmark=""
                aria-label={"Save " + row.label}
                pressed={saved.has(row.item.id)}
                disabled={props.saved !== undefined && !props.onSavedChange}
                onPressedChange={(pressed) => save(row.item.id, pressed)}
              >
                <Bookmark />
              </Toggle>
            </article>
          </div>
        ))}
      </div>
    </section>
  )
}
