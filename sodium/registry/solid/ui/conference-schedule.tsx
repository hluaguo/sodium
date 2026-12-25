import { Dynamic } from "@solidjs/web"
import { createMemo, createSignal, For, Show } from "solid-js"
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
  let page!: HTMLDivElement
  let panel!: HTMLElement
  const level = () => (props.headingLevel === 3 ? 4 : props.headingLevel === 2 ? 3 : 2)
  const [localZone, setZone] = createSignal(() => props.defaultTimeZone)
  const [selected, setSelected] = createSignal<{ date: string; zone: string }>()
  const [filter, setFilter] = createSignal("")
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
  const guide = createMemo(() => conferenceGuide(props.sessions))
  const track = createMemo(() => (guide().tracks.some((item) => item.name === filter()) ? filter() : ""))
  const agenda = createMemo(() => (track() ? props.sessions.filter((item) => item.track === track()) : props.sessions))
  const keynote = createMemo(() => conferenceKeynote(props.sessions, program(), day()?.date))
  const itinerary = createMemo(() => conferenceItinerary(props.sessions, props.saved ?? localSaved(), program()))
  const ids = () => itinerary().ids
  const timetable = createMemo(() => conferenceTimetable(props.sessions, program()))
  const editable = () => props.saved === undefined || !!props.onSavedChange
  const save = (next: string[]) => {
    if (props.saved === undefined) setSaved(next)
    props.onSavedChange?.(next)
  }
  const remove = (id: string) => {
    keepItineraryFocus(panel)
    reflowAgenda(page, () => save(ids().filter((saved) => saved !== id)))
  }
  const toggle = (id: string) => (ids().includes(id) ? remove(id) : reflowAgenda(page, () => save([...ids(), id])))
  const download = () => {
    const entries = itinerary().entries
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
              <Dynamic component={`h${props.headingLevel ?? 1}` as const} data-slot="conference-schedule-title">
                {props.title}
              </Dynamic>
              <Show when={props.venue || program().range}>
                <p>{[program().range, props.venue].filter(Boolean).join(" · ")}</p>
              </Show>
            </div>
          </div>
          <div data-sd-conference-actions="">
            <div role="status" data-sd-conference-total="">
              <span>
                {ids().length} saved · {conferenceDuration(itinerary().duration)}
              </span>
              <span data-sd-session-conflict={itinerary().overlaps.size ? "" : undefined}>
                {itinerary().overlaps.size ? itinerary().overlaps.size + " sessions overlap" : "No overlaps"}
              </span>
            </div>
            <Button onClick={download} disabled={!ids().length}>
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M8 2v8m-3-3 3 3 3-3M2 10v2a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-2" />
              </svg>
              Download .ics
            </Button>
          </div>
        </header>
        <Show when={timetable().hours.length}>
          <section data-sd-conference-program="">
            <Dynamic component={`h${level()}` as const} data-slot="conference-timetable-title">
              Timetable
            </Dynamic>
            <Show when={editable()}>
              <p>Select a session to save it.</p>
            </Show>
            <div data-sd-conference-timetable="" style={{ "--_hours": timetable().hours.length }}>
              <div data-sd-timetable-hours="" aria-hidden="true">
                <For each={timetable().hours} keyed={(item) => item.hour}>
                  {(item) => <span>{item().label}</span>}
                </For>
              </div>
              <For each={timetable().days} keyed={(item) => item.date}>
                {(item) => (
                  <div
                    data-sd-timetable-day=""
                    role="group"
                    aria-label={item().label}
                    data-dimmed={day() && day()!.date !== item().date ? "" : undefined}
                  >
                    <span aria-hidden="true">{item().label}</span>
                    <div>
                      <For each={item().entries} keyed={(entry) => entry.item.id}>
                        {(entry) => (
                          <Button
                            variant="ghost"
                            aria-label={entry().label}
                            aria-pressed={ids().includes(entry().item.id) ? "true" : "false"}
                            data-dimmed={track() && track() !== entry().item.track ? "" : undefined}
                            data-overlap={itinerary().overlaps.has(entry().item.id) ? "" : undefined}
                            disabled={!editable()}
                            style={{
                              "grid-row": entry().lane,
                              "margin-inline-start": entry().inset,
                              width: entry().width,
                            }}
                            onClick={() => toggle(entry().item.id)}
                          >
                            <span>{entry().item.title}</span>
                          </Button>
                        )}
                      </For>
                    </div>
                  </div>
                )}
              </For>
            </div>
          </section>
        </Show>
        <div data-sd-conference-guide="">
          <ScheduleNavigator
            program={program()}
            date={day()?.date}
            saved={ids()}
            headingLevel={level()}
            onDateChange={(date) => reflowAgenda(page, () => setSelected(date ? { date, zone: zone() } : undefined))}
            onTimeZoneChange={
              props.timeZone !== undefined && !props.onTimeZoneChange
                ? undefined
                : (timeZone) => {
                    if (props.timeZone === undefined) setZone(timeZone)
                    props.onTimeZoneChange?.(timeZone)
                  }
            }
          />
          <Show when={guide().tracks.length}>
            <section data-sd-conference-tracks="">
              <Dynamic component={`h${level()}` as const} data-slot="conference-tracks-title">
                Tracks
              </Dynamic>
              <SegmentedControl
                aria-label="Filter by track"
                orientation="vertical"
                value={track() || guide().all}
                onValueChange={(next) => reflowAgenda(page, () => setFilter(next === guide().all ? "" : (next ?? "")))}
              >
                <SegmentedControlItem value={guide().all} aria-label="All tracks">
                  All <span>{program().count}</span>
                </SegmentedControlItem>
                <For each={guide().tracks} keyed={(item) => item.name}>
                  {(item) => (
                    <SegmentedControlItem value={item().name} aria-label={item().name}>
                      {item().name} <span>{item().count}</span>
                    </SegmentedControlItem>
                  )}
                </For>
              </SegmentedControl>
            </section>
          </Show>
          <Show when={guide().rooms.length}>
            <section data-sd-conference-rooms="">
              <Dynamic component={`h${level()}` as const} data-slot="conference-rooms-title">
                Halls &amp; stages
              </Dynamic>
              <ul>
                <For each={guide().rooms} keyed={(room) => room.name}>
                  {(room) => (
                    <li style={{ "--_room-share": room().count / program().count }}>
                      {room().name}
                      <span aria-hidden="true" />
                      <span>{room().count}</span>
                    </li>
                  )}
                </For>
              </ul>
            </section>
          </Show>
        </div>
        <SessionAgenda
          sessions={agenda()}
          timeZone={zone()}
          date={day()?.date}
          locale={props.locale}
          hour12={props.hour12}
          saved={ids()}
          onSavedChange={
            editable()
              ? (next) => reflowAgenda(panel, () => save(conferenceSelection(itinerary().entries, track(), next)))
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
            <Dynamic component={`h${level()}` as const} data-slot="conference-itinerary-title" tabindex={-1}>
              My saved itinerary
            </Dynamic>
            <div data-sd-conference-coverage="">
              <span>
                <AnimatedNumber value={ids().length} label="Saved sessions" locale={props.locale} />
                <span> / {program().count} sessions</span>
              </span>
              <span>
                <Show when={itinerary().hours > 0}>
                  <AnimatedNumber value={itinerary().hours} label="Hours" locale={props.locale} suffix="h" />
                </Show>
                <Show when={itinerary().minutes > 0 || !itinerary().hours}>
                  <AnimatedNumber value={itinerary().minutes} label="Minutes" locale={props.locale} suffix="m" />
                </Show>
              </span>
            </div>
            <Progress aria-label="Program coverage" value={ids().length} max={program().count || 1} />
            <Show when={itinerary().rows.length} fallback={<p>Bookmark a session to add it to your itinerary.</p>}>
              <ol>
                <For each={itinerary().rows} keyed={(row) => row.item.id}>
                  {(row) => (
                    <li data-sd-agenda-key={"saved:" + row().item.id}>
                      <time datetime={row().datetime}>{row().time}</time>
                      <strong>{row().item.title}</strong>
                      <Show when={row().item.room || row().item.track}>
                        <span>{[row().item.room, row().item.track].filter(Boolean).join(" · ")}</span>
                      </Show>
                      <Show when={itinerary().overlaps.has(row().item.id)}>
                        <span data-sd-session-conflict="">Overlaps a saved session</span>
                      </Show>
                      <Show when={editable()}>
                        <Button
                          data-sd-conference-remove=""
                          size="icon"
                          variant="ghost"
                          aria-label={"Remove " + row().item.title}
                          onClick={() => remove(row().item.id)}
                        >
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 16 16"
                            stroke="currentColor"
                            stroke-width="1.5"
                            stroke-linecap="round"
                          >
                            <path d="m4 4 8 8m0-8-8 8" />
                          </svg>
                        </Button>
                      </Show>
                    </li>
                  )}
                </For>
              </ol>
            </Show>
          </section>
          <Show when={keynote()}>
            {(featured) => (
              <section data-sd-conference-keynote="">
                <span>
                  <svg
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    aria-hidden="true"
                  >
                    <rect x="5.5" y="1.5" width="5" height="8" rx="2.5" />
                    <path d="M3 7a5 5 0 0 0 10 0M8 12v2.5" />
                  </svg>
                  Featured keynote
                </span>
                <Dynamic component={`h${level()}` as const} data-slot="conference-keynote-title">
                  {featured().item.title}
                </Dynamic>
                <time datetime={featured().datetime}>{featured().time}</time>
                <Show when={featured().item.speaker || featured().item.room}>
                  <strong>{[featured().item.speaker, featured().item.room].filter(Boolean).join(" · ")}</strong>
                </Show>
                <Show when={featured().item.description}>
                  <p>{featured().item.description}</p>
                </Show>
              </section>
            )}
          </Show>
        </aside>
      </div>
    </div>
  )
}
