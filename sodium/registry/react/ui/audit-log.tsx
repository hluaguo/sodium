"use client"
import { Fragment, useEffect, useRef, useState } from "react"
import { Button } from "./button"
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "./collapsible"
import { Input } from "./input"
import { Select, SelectContent, SelectItem, SelectTrigger } from "./select"
import {
  auditCsv,
  auditDays,
  auditEvents,
  auditFilters,
  auditIcons,
  downloadText,
  filterAuditEvents,
  type AuditCategory,
  type AuditChange,
  type AuditEvent,
  type AuditFilter,
} from "@/lib/sodium-audit-log"
import { observeFilterFlip } from "@/lib/sodium-flip"
import "./audit-log.css"

export type { AuditCategory, AuditChange, AuditEvent, AuditFilter }
export type AuditLogProps = {
  /** Newest first. Events group under their `day` label in this order. */
  events?: AuditEvent[]
  /** Receives the CSV of the events that match the filters. Without it, the CSV downloads. */
  onExport?: (csv: string, events: AuditEvent[]) => unknown
}

export function AuditLog({ events = auditEvents, onExport }: AuditLogProps = {}) {
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState<AuditFilter>("all")
  const list = useRef<HTMLDivElement>(null)
  const shown = filterAuditEvents(events, query, filter)
  const visible = new Set(shown.map((event) => event.id))
  // Filtered-out rows stay mounted and hidden, so their collapsibles never unmount mid-step,
  // and the rows that stay move into place.
  useEffect(() => (list.current ? observeFilterFlip(list.current, "[data-al-item]") : undefined), [])

  function exportCsv() {
    const csv = auditCsv(shown)
    if (onExport) onExport(csv, shown)
    else downloadText("audit-log.csv", csv, "text/csv")
  }

  return (
    <section data-slot="audit-log" aria-label="Audit log">
      <header data-al-head="">
        <h2>Audit log</h2>
        <Button variant="outline" size="sm" onClick={exportCsv}>
          Export CSV
        </Button>
      </header>
      <div data-al-filters="" role="search">
        <Input
          aria-label="Search events"
          placeholder="Search events…"
          autoComplete="off"
          value={query}
          onValueChange={(value) => setQuery(value)}
        />
        <div data-al-filter="">
          <Select
            items={auditFilters}
            value={filter}
            onValueChange={(value) => {
              if (value) setFilter(value as AuditFilter)
            }}
          >
            <SelectTrigger aria-label="Action" />
            <SelectContent>
              {auditFilters.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div data-al-list="" ref={list}>
        {auditDays(events).map((day) => {
          const dayEvents = events.filter((event) => event.day === day)
          const open = dayEvents.some((event) => visible.has(event.id))
          return (
            <Fragment key={day}>
              <h3 data-al-item={`day:${day}`} hidden={!open}>
                {day}
              </h3>
              <ol data-al-day="" hidden={!open}>
                {dayEvents.map((event) => (
                  <li key={event.id} data-al-item={`event:${event.id}`} hidden={!visible.has(event.id)}>
                    <Collapsible>
                      <CollapsibleTrigger data-al-trigger="">
                        <svg
                          data-al-icon=""
                          viewBox="0 0 16 16"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          {auditIcons[event.category].map((path) => (
                            <path key={path} d={path} />
                          ))}
                        </svg>
                        <span data-al-text="">
                          <strong>{event.actor}</strong> {event.action} <strong>{event.target}</strong>
                        </span>
                        <time data-al-time="">{event.time}</time>
                      </CollapsibleTrigger>
                      <CollapsiblePanel>
                        <dl data-al-detail="">
                          {event.changes.map((change) => (
                            <div key={change.field}>
                              <dt>{change.field}</dt>
                              <dd>
                                {change.before !== undefined && <del>{change.before}</del>}
                                {change.before !== undefined && change.after !== undefined && (
                                  <>
                                    <svg
                                      data-al-arrow=""
                                      viewBox="0 0 16 16"
                                      fill="none"
                                      stroke="currentColor"
                                      strokeWidth="1.5"
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      aria-hidden="true"
                                    >
                                      <path d="M3 8h10M9 4l4 4-4 4" />
                                    </svg>
                                    <span data-al-hidden=""> to </span>
                                  </>
                                )}
                                {change.after !== undefined && <ins>{change.after}</ins>}
                              </dd>
                            </div>
                          ))}
                          <div>
                            <dt>IP address</dt>
                            <dd>
                              <code>{event.ip}</code>
                            </dd>
                          </div>
                          <div>
                            <dt>Event</dt>
                            <dd>
                              <code>{event.id}</code>
                            </dd>
                          </div>
                        </dl>
                      </CollapsiblePanel>
                    </Collapsible>
                  </li>
                ))}
              </ol>
            </Fragment>
          )
        })}
        {!shown.length && (
          <div data-al-empty="">
            <p>No events match.</p>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setQuery("")
                setFilter("all")
              }}
            >
              Clear filters
            </Button>
          </div>
        )}
      </div>
      <p data-al-announce="" role="status">
        {shown.length} of {events.length} events
      </p>
    </section>
  )
}
