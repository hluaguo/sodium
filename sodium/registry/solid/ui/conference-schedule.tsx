import { Dynamic } from "@solidjs/web"
import { createMemo, createSignal, Show } from "solid-js"
import { conferenceCalendar, conferenceDuration, type ConferenceScheduleProps } from "@/lib/sodium-conference-schedule"
import { downloadText } from "@/lib/sodium-download-text"
import { scheduleSummary } from "@/lib/sodium-schedule"
import { Button } from "./button"
import { SessionAgenda } from "./session-agenda"
import { ScheduleNavigator, scheduleProgram } from "./schedule-navigator"
import "./conference-schedule.css"

export type { ConferenceScheduleProps } from "@/lib/sodium-conference-schedule"
export type { AgendaSession } from "./session-agenda"
export type { TimeZoneOption } from "./schedule-navigator"

export function ConferenceSchedule(props: ConferenceScheduleProps) {
  const [localZone, setZone] = createSignal(() => props.defaultTimeZone)
  const [selected, setSelected] = createSignal<{ date: string; zone: string }>()
  const [localSaved, setSaved] = createSignal<readonly string[]>(() => props.defaultSaved ?? [])
  const program = createMemo(() =>
    scheduleProgram(props.sessions, {
      zones: props.zones,
      timeZone: props.timeZone ?? localZone(),
      locale: props.locale,
      hour12: props.hour12,
    }),
  )
  const zone = () => program().timeZone
  const day = createMemo(() =>
    selected()?.zone === zone() ? program().days.find((day) => day.date === selected()?.date) : undefined,
  )
  const summary = createMemo(() => scheduleSummary(props.sessions, props.saved ?? localSaved()))
  const ids = createMemo(() => summary().entries.map((entry) => entry.id))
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
        <ScheduleNavigator
          program={program()}
          date={day()?.date}
          saved={ids()}
          headingLevel={props.headingLevel === 3 ? 4 : props.headingLevel === 2 ? 3 : 2}
          onDateChange={(date) => setSelected(date ? { date, zone: zone() } : undefined)}
          onTimeZoneChange={
            props.timeZone !== undefined && !props.onTimeZoneChange
              ? undefined
              : (timeZone) => {
                  if (props.timeZone === undefined) setZone(timeZone)
                  props.onTimeZoneChange?.(timeZone)
                }
          }
        />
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
