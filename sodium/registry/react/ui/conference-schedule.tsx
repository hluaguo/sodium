"use client"
import { useMemo, useRef, useState, type CSSProperties } from "react"
import {
  conferenceCalendar,
  conferenceDuration,
  conferenceGuide,
  conferenceItinerary,
  conferenceKeynote,
  conferenceSelection,
  conferenceTimetable,
  keepItineraryFocus,
  tiltItinerary,
  type ConferenceScheduleProps,
} from "@/lib/sodium-conference-schedule"
import { downloadText } from "@/lib/sodium-download-text"
import { reflowAgenda } from "@/lib/sodium-session-agenda"
import { AnimatedNumber } from "./animated-number"
import { Button } from "./button"
import { Progress } from "./progress"
import { ScheduleNavigator, scheduleProgram } from "./schedule-navigator"
import { SegmentedControl, SegmentedControlItem } from "./segmented-control"
import { SessionAgenda } from "./session-agenda"
import "./conference-schedule.css"

export type { ConferenceScheduleProps } from "@/lib/sodium-conference-schedule"
export type { AgendaSession } from "./session-agenda"
export type { TimeZoneOption } from "./schedule-navigator"

export function ConferenceSchedule(props: ConferenceScheduleProps) {
  const page = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLElement>(null)
  const Heading = `h${props.headingLevel ?? 1}` as const
  const level = props.headingLevel === 3 ? 4 : props.headingLevel === 2 ? 3 : 2
  const SectionHeading = `h${level}` as const
  const { sessions, locale, hour12 } = props
  const [localZone, setZone] = useState(props.defaultTimeZone)
  const [selected, setSelected] = useState<{ date: string; zone: string }>()
  const [filter, setFilter] = useState("")
  const [localSaved, setSaved] = useState<readonly string[]>(props.defaultSaved ?? [])
  const timeZone = props.timeZone ?? localZone
  const program = useMemo(
    () => scheduleProgram(sessions, { zones: props.zones, timeZone, locale, hour12 }),
    [sessions, props.zones, timeZone, locale, hour12],
  )
  const zone = program.timeZone
  const day = selected?.zone === zone ? program.days.find((day) => day.date === selected.date) : undefined
  const { tracks, rooms, all } = useMemo(() => conferenceGuide(sessions), [sessions])
  const track = tracks.some((item) => item.name === filter) ? filter : ""
  const agenda = useMemo(() => (track ? sessions.filter((item) => item.track === track) : sessions), [sessions, track])
  const keynote = useMemo(() => conferenceKeynote(sessions, program, day?.date), [sessions, program, day])
  const itinerary = useMemo(
    () => conferenceItinerary(sessions, props.saved ?? localSaved, program),
    [sessions, props.saved, localSaved, program],
  )
  const { entries, ids, duration, overlaps } = itinerary
  const timetable = useMemo(() => conferenceTimetable(sessions, program), [sessions, program])
  const editable = props.saved === undefined || !!props.onSavedChange
  const save = (next: string[]) => {
    if (props.saved === undefined) setSaved(next)
    props.onSavedChange?.(next)
  }
  const remove = (id: string) => {
    keepItineraryFocus(panel.current)
    reflowAgenda(page.current, () => save(ids.filter((saved) => saved !== id)))
  }
  const toggle = (id: string) => (ids.includes(id) ? remove(id) : reflowAgenda(page.current, () => save([...ids, id])))
  const download = () => {
    if (!entries.length) return
    const file = conferenceCalendar(props.id, entries, props.venue)
    if (props.onExport) props.onExport(file, entries)
    else downloadText("schedule.ics", file, "text/calendar;charset=utf-8")
  }

  return (
    <div data-slot="conference-schedule">
      <div ref={page} data-sd-conference-page="">
        <header data-slot="conference-schedule-header">
          <div data-sd-conference-name="">
            <span data-sd-conference-mark="" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            <div>
              <Heading data-slot="conference-schedule-title">{props.title}</Heading>
              {(props.venue || program.range) && <p>{[program.range, props.venue].filter(Boolean).join(" · ")}</p>}
            </div>
          </div>
          <div data-sd-conference-actions="">
            <div role="status" data-sd-conference-total="">
              <span>
                {ids.length} saved · {conferenceDuration(duration)}
              </span>
              <span data-sd-session-conflict={overlaps.size ? "" : undefined}>
                {overlaps.size ? overlaps.size + " sessions overlap" : "No overlaps"}
              </span>
            </div>
            <Button onClick={download} disabled={!ids.length}>
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M8 2v8m-3-3 3 3 3-3M2 10v2a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-2" />
              </svg>
              Download .ics
            </Button>
          </div>
        </header>
        {timetable.hours.length > 0 && (
          <section data-sd-conference-program="">
            <SectionHeading data-slot="conference-timetable-title">Timetable</SectionHeading>
            {editable && <p>Select a session to save it.</p>}
            <div data-sd-conference-timetable="" style={{ "--_hours": timetable.hours.length } as CSSProperties}>
              <div data-sd-timetable-hours="" aria-hidden="true">
                {timetable.hours.map(({ hour, label }) => (
                  <span key={hour}>{label}</span>
                ))}
              </div>
              {timetable.days.map((item) => (
                <div
                  key={item.date}
                  data-sd-timetable-day=""
                  role="group"
                  aria-label={item.label}
                  data-dimmed={day && day.date !== item.date ? "" : undefined}
                >
                  <span aria-hidden="true">{item.label}</span>
                  <div>
                    {item.entries.map((entry) => (
                      <Button
                        key={entry.item.id}
                        variant="ghost"
                        aria-label={entry.label}
                        aria-pressed={ids.includes(entry.item.id)}
                        data-dimmed={track && track !== entry.item.track ? "" : undefined}
                        data-overlap={overlaps.has(entry.item.id) ? "" : undefined}
                        disabled={!editable}
                        style={{ gridRow: entry.lane, marginInlineStart: entry.inset, width: entry.width }}
                        onClick={() => toggle(entry.item.id)}
                      >
                        <span>{entry.item.title}</span>
                      </Button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
        <div data-sd-conference-guide="">
          <ScheduleNavigator
            program={program}
            date={day?.date}
            saved={ids}
            headingLevel={level}
            onDateChange={(date) => reflowAgenda(page.current, () => setSelected(date ? { date, zone } : undefined))}
            onTimeZoneChange={
              props.timeZone !== undefined && !props.onTimeZoneChange
                ? undefined
                : (next) => {
                    if (props.timeZone === undefined) setZone(next)
                    props.onTimeZoneChange?.(next)
                  }
            }
          />
          {tracks.length > 0 && (
            <section data-sd-conference-tracks="">
              <SectionHeading data-slot="conference-tracks-title">Tracks</SectionHeading>
              <SegmentedControl
                aria-label="Filter by track"
                orientation="vertical"
                value={track || all}
                onValueChange={(next) => reflowAgenda(page.current, () => setFilter(next === all ? "" : (next ?? "")))}
              >
                <SegmentedControlItem value={all} aria-label="All tracks">
                  All <span>{program.count}</span>
                </SegmentedControlItem>
                {tracks.map((item) => (
                  <SegmentedControlItem key={item.name} value={item.name} aria-label={item.name}>
                    {item.name} <span>{item.count}</span>
                  </SegmentedControlItem>
                ))}
              </SegmentedControl>
            </section>
          )}
          {rooms.length > 0 && (
            <section data-sd-conference-rooms="">
              <SectionHeading data-slot="conference-rooms-title">Halls &amp; stages</SectionHeading>
              <ul>
                {rooms.map((room) => (
                  <li key={room.name} style={{ "--_room-share": room.count / program.count } as CSSProperties}>
                    {room.name}
                    <span aria-hidden="true" />
                    <span>{room.count}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <SessionAgenda
          sessions={agenda}
          timeZone={zone}
          date={day?.date}
          locale={locale}
          hour12={hour12}
          saved={ids}
          onSavedChange={
            editable
              ? (next) => reflowAgenda(panel.current, () => save(conferenceSelection(entries, track, next)))
              : undefined
          }
        />
        <aside data-sd-conference-personal="" aria-label="Personal program">
          <section
            ref={panel}
            data-sd-conference-itinerary=""
            onPointerMove={tiltItinerary}
            onPointerLeave={tiltItinerary}
            onPointerCancel={tiltItinerary}
          >
            <span data-sd-conference-pass="" aria-hidden="true" />
            <SectionHeading data-slot="conference-itinerary-title" tabIndex={-1}>
              My saved itinerary
            </SectionHeading>
            <div data-sd-conference-coverage="">
              <span>
                <AnimatedNumber value={ids.length} label="Saved sessions" locale={locale} />
                <span> / {program.count} sessions</span>
              </span>
              <span>
                {itinerary.hours > 0 && (
                  <AnimatedNumber value={itinerary.hours} label="Hours" locale={locale} suffix="h" />
                )}
                {(itinerary.minutes > 0 || !itinerary.hours) && (
                  <AnimatedNumber value={itinerary.minutes} label="Minutes" locale={locale} suffix="m" />
                )}
              </span>
            </div>
            <Progress aria-label="Program coverage" value={ids.length} max={program.count || 1} />
            {itinerary.rows.length ? (
              <ol>
                {itinerary.rows.map(({ item, datetime, time }) => (
                  <li key={item.id} data-sd-agenda-key={"saved:" + item.id}>
                    <time dateTime={datetime}>{time}</time>
                    <strong>{item.title}</strong>
                    {(item.room || item.track) && <span>{[item.room, item.track].filter(Boolean).join(" · ")}</span>}
                    {overlaps.has(item.id) && <span data-sd-session-conflict="">Overlaps a saved session</span>}
                    {editable && (
                      <Button
                        data-sd-conference-remove=""
                        size="icon"
                        variant="ghost"
                        aria-label={"Remove " + item.title}
                        onClick={() => remove(item.id)}
                      >
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 16 16"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                        >
                          <path d="m4 4 8 8m0-8-8 8" />
                        </svg>
                      </Button>
                    )}
                  </li>
                ))}
              </ol>
            ) : (
              <p>Bookmark a session to add it to your itinerary.</p>
            )}
          </section>
          {keynote && (
            <section data-sd-conference-keynote="">
              <span>
                <svg
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <rect x="5.5" y="1.5" width="5" height="8" rx="2.5" />
                  <path d="M3 7a5 5 0 0 0 10 0M8 12v2.5" />
                </svg>
                Featured keynote
              </span>
              <SectionHeading data-slot="conference-keynote-title">{keynote.item.title}</SectionHeading>
              <time dateTime={keynote.datetime}>{keynote.time}</time>
              {(keynote.item.speaker || keynote.item.room) && (
                <strong>{[keynote.item.speaker, keynote.item.room].filter(Boolean).join(" · ")}</strong>
              )}
              {keynote.item.description && <p>{keynote.item.description}</p>}
            </section>
          )}
        </aside>
      </div>
    </div>
  )
}
