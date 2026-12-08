import { createMemo, createSignal, For, onSettled, Show } from "solid-js"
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

export function AuditLog(props: AuditLogProps = {}) {
  const [query, setQuery] = createSignal("")
  const [filter, setFilter] = createSignal<AuditFilter>("all")
  let list!: HTMLDivElement
  const events = () => props.events ?? auditEvents
  const shown = createMemo(() => filterAuditEvents(events(), query(), filter()))
  const visible = createMemo(() => new Set(shown().map((event) => event.id)))
  // Filtered-out rows stay mounted and hidden, so their collapsibles never unmount mid-step,
  // and the rows that stay move into place.
  onSettled(() => observeFilterFlip(list, "[data-al-item]"))

  function exportCsv() {
    const csv = auditCsv(shown())
    if (props.onExport) props.onExport(csv, shown())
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
          autocomplete="off"
          value={query()}
          onValueChange={(value) => setQuery(value)}
        />
        <div data-al-filter="">
          <Select
            items={auditFilters}
            value={filter()}
            onValueChange={(value) => {
              if (value) setFilter(value as AuditFilter)
            }}
          >
            <SelectTrigger aria-label="Action" />
            <SelectContent>
              <For each={auditFilters}>{(option) => <SelectItem value={option.value}>{option.label}</SelectItem>}</For>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div data-al-list="" ref={list}>
        <For each={auditDays(events())}>
          {(day) => {
            const dayEvents = () => events().filter((event) => event.day === day)
            const open = () => dayEvents().some((event) => visible().has(event.id))
            return (
              <>
                <h3 data-al-item={`day:${day}`} hidden={!open()}>
                  {day}
                </h3>
                <ol data-al-day="" hidden={!open()}>
                  <For each={dayEvents()}>
                    {(event) => (
                      <li data-al-item={`event:${event.id}`} hidden={!visible().has(event.id)}>
                        <Collapsible>
                          <CollapsibleTrigger data-al-trigger="">
                            <svg
                              data-al-icon=""
                              viewBox="0 0 16 16"
                              fill="none"
                              stroke="currentColor"
                              stroke-width="1.5"
                              stroke-linecap="round"
                              stroke-linejoin="round"
                              aria-hidden="true"
                            >
                              <For each={auditIcons[event.category]}>{(path) => <path d={path} />}</For>
                            </svg>
                            <span data-al-text="">
                              <strong>{event.actor}</strong> {event.action} <strong>{event.target}</strong>
                            </span>
                            <time data-al-time="">{event.time}</time>
                          </CollapsibleTrigger>
                          <CollapsiblePanel>
                            <dl data-al-detail="">
                              <For each={event.changes}>
                                {(change) => (
                                  <div>
                                    <dt>{change.field}</dt>
                                    <dd>
                                      <Show when={change.before !== undefined}>
                                        <del>{change.before}</del>
                                      </Show>
                                      <Show when={change.before !== undefined && change.after !== undefined}>
                                        <svg
                                          data-al-arrow=""
                                          viewBox="0 0 16 16"
                                          fill="none"
                                          stroke="currentColor"
                                          stroke-width="1.5"
                                          stroke-linecap="round"
                                          stroke-linejoin="round"
                                          aria-hidden="true"
                                        >
                                          <path d="M3 8h10M9 4l4 4-4 4" />
                                        </svg>
                                        <span data-al-hidden=""> to </span>
                                      </Show>
                                      <Show when={change.after !== undefined}>
                                        <ins>{change.after}</ins>
                                      </Show>
                                    </dd>
                                  </div>
                                )}
                              </For>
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
                    )}
                  </For>
                </ol>
              </>
            )
          }}
        </For>
        <Show when={!shown().length}>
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
        </Show>
      </div>
      <p data-al-announce="" role="status">
        {shown().length} of {events().length} events
      </p>
    </section>
  )
}
