import { createMemo, createSignal, For, Show } from "solid-js"
import { Avatar, AvatarFallback, AvatarImage } from "./avatar"
import { Button } from "@/components/ui/button"
import {
  availableSlots,
  defaultMeetingDay,
  meetingDate,
  meetingDayLabel,
  meetingInitials,
  meetingWeekLabel,
  type MeetingPlannerProps,
} from "@/lib/sodium-meeting-planner"
import "./meeting-planner.css"

export type {
  MeetingSlot,
  MeetingDay,
  MeetingWeek,
  MeetingSelection,
  MeetingPlannerProps,
} from "@/lib/sodium-meeting-planner"

export function MeetingPlanner(props: MeetingPlannerProps) {
  const [weekIndex, setWeekIndex] = createSignal(0)
  const [date, setDate] = createSignal<string | null>(null)
  const [time, setTime] = createSignal<string | null>(null)
  const index = createMemo(() => Math.min(weekIndex(), Math.max(0, props.weeks.length - 1)))
  const week = createMemo(() => props.weeks[index()])
  const day = createMemo(() => week()?.days.find((day) => day.date === date()) ?? defaultMeetingDay(week()))
  const selected = createMemo(() => day()?.slots.find((slot) => slot.time === time() && !slot.unavailable))
  const changeWeek = (offset: number) => {
    setWeekIndex(Math.max(0, Math.min(index() + offset, props.weeks.length - 1)))
    setDate(null)
    setTime(null)
  }
  const submit = () => {
    const currentDay = day()
    const slot = selected()
    if (currentDay && slot) return props.onSchedule({ date: currentDay.date, time: slot.time })
  }

  return (
    <section data-sodium-block="" data-slot="meeting-planner" aria-label={props.title}>
      <header data-mp-header="">
        <div data-mp-symbol="" aria-hidden="true">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <rect x="3" y="5" width="18" height="16" rx="3" />
            <path d="M7 3v4m10-4v4M3 10h18m-13 5 2.5 2.5L16 13" />
          </svg>
        </div>
        <div>
          <h3 data-slot="meeting-planner-title">{props.title}</h3>
        </div>
        <span data-mp-timezone="">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
            <circle cx="8" cy="8" r="6" />
            <ellipse cx="8" cy="8" rx="2.5" ry="6" />
            <path d="M2 8h12" />
          </svg>
          {props.timezone}
        </span>
      </header>
      <div data-mp-body="">
        <div data-mp-calendar="">
          <div data-mp-week-nav="">
            <strong aria-live="polite">{meetingWeekLabel(week())}</strong>
            <div>
              <Button
                size="icon"
                variant="ghost"
                aria-label="Previous week"
                disabled={index() === 0}
                onClick={() => changeWeek(-1)}
              >
                <svg
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path d="m10 4-4 4 4 4" />
                </svg>
              </Button>
              <Button
                size="icon"
                variant="ghost"
                aria-label="Next week"
                disabled={index() >= props.weeks.length - 1}
                onClick={() => changeWeek(1)}
              >
                <svg
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path d="m6 4 4 4-4 4" />
                </svg>
              </Button>
            </div>
          </div>
          <div data-mp-days="" role="group" aria-label="Meeting dates">
            <For each={week()?.days ?? []} keyed={(item) => item.date}>
              {(item) => (
                <Button
                  variant={item().date === day()?.date ? "primary" : "ghost"}
                  aria-pressed={item().date === day()?.date ? "true" : "false"}
                  aria-label={meetingDayLabel(item().date)}
                  data-available={availableSlots(item()) > 0 ? "" : undefined}
                  onClick={() => {
                    setDate(item().date)
                    setTime(null)
                  }}
                >
                  <span>{meetingDate(item().date, { weekday: "short" })}</span>
                  <strong>{meetingDate(item().date, { day: "numeric" })}</strong>
                  <span data-mp-dot="" aria-hidden="true" />
                </Button>
              )}
            </For>
          </div>
          <div data-mp-slots-head="">
            <strong>Time slots</strong>
            <span>{day() ? availableSlots(day()!) : 0} available</span>
          </div>
          <div data-mp-slots="" role="group" aria-label="Meeting time slots">
            <For
              each={day()?.slots ?? []}
              keyed={(item) => item.time}
              fallback={<p data-slot="meeting-empty">No time slots for this date.</p>}
            >
              {(slot) => (
                <Button
                  variant={selected()?.time === slot().time ? "secondary" : "outline"}
                  disabled={slot().unavailable}
                  aria-pressed={selected()?.time === slot().time ? "true" : "false"}
                  aria-label={slot().time}
                  onClick={() => {
                    setDate(day()?.date ?? null)
                    setTime(slot().time)
                  }}
                >
                  <span>{slot().time}</span>
                  <Show
                    when={selected()?.time === slot().time}
                    fallback={<span data-mp-slot-indicator="" aria-hidden="true" />}
                  >
                    <svg
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.5"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      aria-hidden="true"
                    >
                      <path d="m3.5 8 3 3 6-6" />
                    </svg>
                  </Show>
                </Button>
              )}
            </For>
          </div>
        </div>
        <aside data-mp-summary="" aria-label="Meeting summary">
          <div data-mp-host="">
            <Avatar aria-hidden="true">
              {props.hostImage ? <AvatarImage src={props.hostImage} alt="" /> : null}
              <AvatarFallback>{meetingInitials(props.host)}</AvatarFallback>
            </Avatar>
            <div>
              <strong>{props.host}</strong>
              <span>Host</span>
            </div>
          </div>
          <ul data-slot="meeting-details">
            <li>
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                aria-hidden="true"
              >
                <circle cx="8" cy="8" r="6" />
                <path d="M8 4.5V8l2 1.5" />
              </svg>
              {props.duration} minutes
            </li>
            <li>
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <rect x="2" y="4.5" width="8" height="7" rx="1.5" />
                <path d="m10 6.5 4-2v7l-4-2" />
              </svg>
              {props.location}
            </li>
          </ul>
          <div data-mp-selection="" aria-live="polite">
            <span>Selected time</span>
            <Show when={day() && selected()} fallback={<strong>Choose a time slot</strong>}>
              <strong>{meetingDate(day()!.date, { weekday: "long", month: "short", day: "numeric" })}</strong>
              <span data-mp-selected-time="">
                {selected()!.time} · {props.timezone}
              </span>
            </Show>
          </div>
          <Button disabled={!selected()} onClick={submit} pendingAnnouncement="Booking meeting">
            Book meeting
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M3 8h10m-4-4 4 4-4 4" />
            </svg>
          </Button>
          <Show when={props.message}>
            <p data-slot="meeting-message" role="status">
              {props.message}
            </p>
          </Show>
        </aside>
      </div>
    </section>
  )
}
