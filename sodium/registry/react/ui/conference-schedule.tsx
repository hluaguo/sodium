"use client"
import { useMemo, useState } from "react"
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
  const Heading = `h${props.headingLevel ?? 1}` as const
  const SectionHeading = props.headingLevel === 3 ? "h4" : props.headingLevel === 2 ? "h3" : "h2"
  const { sessions, locale, hour12 } = props
  const [localZone, setZone] = useState(props.defaultTimeZone)
  const [selected, setSelected] = useState<{ date: string; zone: string }>()
  const [localSaved, setSaved] = useState<readonly string[]>(props.defaultSaved ?? [])
  const zone = conferenceZone(props.zones, props.timeZone ?? localZone)
  const program = useMemo(() => conferenceProgram(sessions, zone, locale, hour12), [sessions, zone, locale, hour12])
  const day = selected?.zone === zone ? program.days.find((day) => day.date === selected.date) : undefined
  const summary = useMemo(
    () => scheduleSummary(sessions, props.saved ?? localSaved),
    [sessions, props.saved, localSaved],
  )
  const ids = useMemo(() => summary.entries.map((entry) => entry.id), [summary])
  const bookmarks = new Set(ids)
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
        <aside data-sd-program-filters="" aria-label="Program settings">
          <div>
            <SectionHeading data-slot="conference-schedule-zone">Time zone</SectionHeading>
            {props.zones.length > 1 && (props.timeZone === undefined || props.onTimeZoneChange) ? (
              <TimeZonePicker
                zones={props.zones}
                value={zone}
                at={day?.first ?? program.first}
                locale={locale}
                hour12={hour12}
                onValueChange={(value, details) => {
                  if (!value) return details.cancel()
                  if (value === zone) return
                  setSelected(undefined)
                  if (props.timeZone === undefined) setZone(value)
                  props.onTimeZoneChange?.(value)
                }}
              />
            ) : (
              <span>{zone}</span>
            )}
          </div>
          {program.days.length > 1 && (
            <div data-sd-conference-days="" role="group" aria-label="Program dates">
              <Button variant="ghost" aria-label="All dates" aria-pressed={!day} onClick={() => setSelected(undefined)}>
                All dates
                <span data-sd-conference-count="">{sessions.length}</span>
              </Button>
              {program.days.map((item) => (
                <Button
                  key={item.date}
                  variant="ghost"
                  aria-label={"Show " + item.label}
                  aria-description={item.bars.length + (item.bars.length === 1 ? " session" : " sessions")}
                  aria-pressed={day?.date === item.date}
                  onClick={() => setSelected({ date: item.date, zone })}
                >
                  {item.label}
                  <span data-sd-conference-count="">{item.bars.length}</span>
                  <span data-sd-day-track="" aria-hidden="true">
                    {item.bars.map((bar) => (
                      <span
                        key={bar.id}
                        data-saved={bookmarks.has(bar.id) ? "" : undefined}
                        style={{ gridRow: bar.lane, marginInlineStart: bar.start, width: bar.width }}
                      />
                    ))}
                  </span>
                </Button>
              ))}
            </div>
          )}
        </aside>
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
