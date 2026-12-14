"use client"
import { useMemo, useState } from "react"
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
  const Heading = `h${props.headingLevel ?? 1}` as const
  const { sessions, locale, hour12 } = props
  const [localZone, setZone] = useState(props.defaultTimeZone)
  const [selected, setSelected] = useState<{ date: string; zone: string }>()
  const [localSaved, setSaved] = useState<readonly string[]>(props.defaultSaved ?? [])
  const timeZone = props.timeZone ?? localZone
  const program = useMemo(
    () => scheduleProgram(sessions, { zones: props.zones, timeZone, locale, hour12 }),
    [sessions, props.zones, timeZone, locale, hour12],
  )
  const zone = program.timeZone
  const day = selected?.zone === zone ? program.days.find((day) => day.date === selected.date) : undefined
  const summary = useMemo(
    () => scheduleSummary(sessions, props.saved ?? localSaved),
    [sessions, props.saved, localSaved],
  )
  const ids = useMemo(() => summary.entries.map((entry) => entry.id), [summary])
  const save = (next: string[]) => {
    if (props.saved === undefined) setSaved(next)
    props.onSavedChange?.(next)
  }
  const download = () => {
    const entries = summary.entries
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
            <Heading data-slot="conference-schedule-title">{props.title}</Heading>
            {(props.venue || program.range) && <p>{[program.range, props.venue].filter(Boolean).join(" · ")}</p>}
          </div>
          <div data-sd-conference-actions="">
            <div role="status" data-sd-conference-total="">
              <span>
                {ids.length} saved{ids.length ? " · " + conferenceDuration(summary.duration) : ""}
              </span>
              {summary.overlaps.size > 0 && (
                <span data-sd-session-conflict="">{summary.overlaps.size} sessions overlap</span>
              )}
            </div>
            <Button variant="outline" onClick={download} disabled={!ids.length}>
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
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
          program={program}
          date={day?.date}
          saved={ids}
          headingLevel={props.headingLevel === 3 ? 4 : props.headingLevel === 2 ? 3 : 2}
          onDateChange={(date) => setSelected(date ? { date, zone } : undefined)}
          onTimeZoneChange={
            props.timeZone !== undefined && !props.onTimeZoneChange
              ? undefined
              : (next) => {
                  if (props.timeZone === undefined) setZone(next)
                  props.onTimeZoneChange?.(next)
                }
          }
        />
        <SessionAgenda
          sessions={sessions}
          timeZone={zone}
          date={day?.date}
          locale={locale}
          hour12={hour12}
          saved={ids}
          onSavedChange={props.saved !== undefined && !props.onSavedChange ? undefined : save}
        />
      </div>
    </div>
  )
}
