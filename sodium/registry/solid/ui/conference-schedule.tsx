import { Dynamic } from "@solidjs/web"
import { createMemo, createSignal, For, Show } from "solid-js"
import {
  conferenceCalendar,
  conferenceDuration,
  conferenceProgram,
  conferenceZone,
  type ConferenceScheduleProps,
} from "@/lib/sodium-conference-schedule"
import { downloadText } from "@/lib/sodium-download-text"
import { scheduleSummary } from "@/lib/sodium-schedule"
import { Button } from "./button"
import { SessionAgenda } from "./session-agenda"
import { TimeZonePicker } from "./time-zone-picker"
import "./conference-schedule.css"

export type { ConferenceScheduleProps } from "@/lib/sodium-conference-schedule"
export type { AgendaSession } from "./session-agenda"
export type { TimeZoneOption } from "./time-zone-picker"

export function ConferenceSchedule(props: ConferenceScheduleProps) {
  const [localZone, setZone] = createSignal(() => props.defaultTimeZone)
  const [selected, setSelected] = createSignal<{ date: string; zone: string }>()
  const [localSaved, setSaved] = createSignal<readonly string[]>(() => props.defaultSaved ?? [])
  const zone = createMemo(() => conferenceZone(props.zones, props.timeZone ?? localZone()))
  const program = createMemo(() => conferenceProgram(props.sessions, zone(), props.locale, props.hour12))
  const day = createMemo(() =>
    selected()?.zone === zone() ? program().days.find((day) => day.date === selected()?.date) : undefined,
  )
  const summary = createMemo(() => scheduleSummary(props.sessions, props.saved ?? localSaved()))
  const ids = createMemo(() => summary().entries.map((entry) => entry.id))
  const bookmarks = createMemo(() => new Set(ids()))
  const save = (next: string[]) => {
    if (props.saved === undefined) setSaved(next)
    props.onSavedChange?.(next)
  }
  const download = () => {
    const entries = summary().entries
    if (!entries.length) return
    const file = conferenceCalendar(props.id, entries, props.venue)
    if (props.onExport) props.onExport(file, entries)
    else downloadText("schedule.ics", file, "text/calendar;charset=utf-8")
  }

  return (
    <div data-slot="conference-schedule">
      <div data-sd-conference-page="">
        <header data-slot="conference-schedule-header">
          <div data-sd-conference-name="">
            <Dynamic component={`h${props.headingLevel ?? 1}` as const} data-slot="conference-schedule-title">
              {props.title}
            </Dynamic>
            <Show when={props.venue || program().range}>
              <p>{[program().range, props.venue].filter(Boolean).join(" · ")}</p>
            </Show>
          </div>
          <div data-sd-conference-actions="">
            <div role="status" data-sd-conference-total="">
              <span>
                {ids().length} saved{ids().length ? " · " + conferenceDuration(summary().duration) : ""}
              </span>
              <Show when={summary().overlaps.size}>
                <span data-sd-session-conflict="">{summary().overlaps.size} sessions overlap</span>
              </Show>
            </div>
            <Button variant="outline" onClick={download} disabled={!ids().length}>
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <rect x="2" y="3.5" width="12" height="10.5" rx="2" />
                <path d="M5 2v3m6-3v3M2 7h12m-8 3.5h4" />
              </svg>
              Download .ics
            </Button>
          </div>
        </header>
        <aside data-sd-program-filters="" aria-label="Program settings">
          <div>
            <Dynamic
              component={props.headingLevel === 3 ? "h4" : props.headingLevel === 2 ? "h3" : "h2"}
              data-slot="conference-schedule-zone"
            >
              Time zone
            </Dynamic>
            <Show
              when={props.zones.length > 1 && (props.timeZone === undefined || props.onTimeZoneChange)}
              fallback={<span>{zone()}</span>}
            >
              <TimeZonePicker
                zones={props.zones}
                value={zone()}
                at={day()?.first ?? program().first}
                locale={props.locale}
                hour12={props.hour12}
                onValueChange={(value, details) => {
                  if (!value) return details.cancel()
                  if (value === zone()) return
                  setSelected(undefined)
                  if (props.timeZone === undefined) setZone(value)
                  props.onTimeZoneChange?.(value)
                }}
              />
            </Show>
          </div>
          <Show when={program().days.length > 1}>
            <div data-sd-conference-days="" role="group" aria-label="Program dates">
              <Button
                variant="ghost"
                aria-label="All dates"
                aria-pressed={!day() ? "true" : "false"}
                onClick={() => setSelected(undefined)}
              >
                All dates
                <span data-sd-conference-count="">{props.sessions.length}</span>
              </Button>
              <For each={program().days} keyed={(item) => item.date}>
                {(item) => (
                  <Button
                    variant="ghost"
                    aria-label={"Show " + item().label}
                    aria-description={item().bars.length + (item().bars.length === 1 ? " session" : " sessions")}
                    aria-pressed={day()?.date === item().date ? "true" : "false"}
                    onClick={() => setSelected({ date: item().date, zone: zone() })}
                  >
                    {item().label}
                    <span data-sd-conference-count="">{item().bars.length}</span>
                    <span data-sd-day-track="" aria-hidden="true">
                      <For each={item().bars}>
                        {(bar) => (
                          <span
                            data-saved={bookmarks().has(bar.id) ? "" : undefined}
                            style={{ "grid-row": bar.lane, "margin-inline-start": bar.start, width: bar.width }}
                          />
                        )}
                      </For>
                    </span>
                  </Button>
                )}
              </For>
            </div>
          </Show>
        </aside>
        <SessionAgenda
          sessions={props.sessions}
          timeZone={zone()}
          date={day()?.date}
          locale={props.locale}
          hour12={props.hour12}
          saved={ids()}
          onSavedChange={props.saved !== undefined && !props.onSavedChange ? undefined : save}
        />
      </div>
    </div>
  )
}
