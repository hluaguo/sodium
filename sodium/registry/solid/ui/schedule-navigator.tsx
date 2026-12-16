import { Dynamic } from "@solidjs/web"
import { createEffect, createMemo, For, Show } from "solid-js"
import {
  dayDescription,
  dayTrackKey,
  trackProgramDay,
  type ScheduleNavigatorProps,
} from "@/lib/sodium-schedule-navigator"
import { Button } from "./button"
import { TimeZonePicker } from "./time-zone-picker"
import "./schedule-navigator.css"

export { scheduleProgram } from "@/lib/sodium-schedule-navigator"
export type { ScheduleNavigatorProps, ScheduleProgram, ProgramOptions } from "@/lib/sodium-schedule-navigator"
export type { TimeZoneOption } from "./time-zone-picker"

export function ScheduleNavigator(props: ScheduleNavigatorProps) {
  const saved = createMemo(() => new Set(props.saved))
  const day = createMemo(() => props.program.days.find((day) => day.date === props.date))
  let list!: HTMLDivElement
  createEffect(
    () => [props.program.days, day()] as const,
    ([days]) => (days.length > 1 ? trackProgramDay(list) : undefined),
  )
  return (
    <aside data-slot="schedule-navigator" aria-label="Program settings">
      <div>
        <Dynamic component={`h${props.headingLevel ?? 2}` as const} data-slot="schedule-navigator-zone">
          Time zone
        </Dynamic>
        <Show
          when={props.program.zones.length > 1 && !!props.onTimeZoneChange}
          fallback={<span>{props.program.timeZone}</span>}
        >
          <TimeZonePicker
            zones={props.program.zones}
            value={props.program.timeZone}
            at={day()?.first ?? props.program.first}
            locale={props.program.locale}
            hour12={props.program.hour12}
            onValueChange={(value, details) => {
              if (!value) return details.cancel()
              if (value === props.program.timeZone) return
              props.onDateChange()
              props.onTimeZoneChange?.(value)
            }}
          />
        </Show>
      </div>
      <Show when={props.program.days.length > 1}>
        <div ref={list} data-sd-program-days="" role="group" aria-label="Program dates">
          <Button
            variant="ghost"
            aria-label="All dates"
            aria-pressed={!day() ? "true" : "false"}
            onClick={() => props.onDateChange()}
          >
            All dates
            <span data-sd-program-count="">{props.program.count}</span>
          </Button>
          <For each={props.program.days} keyed={(item) => item.date}>
            {(item) => (
              <Button
                variant="ghost"
                aria-label={"Show " + item().label}
                aria-description={dayDescription(item(), saved())}
                aria-pressed={day()?.date === item().date ? "true" : "false"}
                onClick={() => props.onDateChange(item().date)}
              >
                {item().label}
                <span data-sd-program-count="">{item().bars.length}</span>
                <Show when={dayTrackKey(item(), props.program.timeZone, saved())} keyed>
                  {(_key) => (
                    <span data-sd-day-track="" aria-hidden="true">
                      <For each={item().bars} keyed={(entry) => entry.id}>
                        {(bar) => (
                          <span
                            data-saved={saved().has(bar().id) ? "" : undefined}
                            style={{ "grid-row": bar().lane, "margin-inline-start": bar().start, width: bar().width }}
                          />
                        )}
                      </For>
                    </span>
                  )}
                </Show>
              </Button>
            )}
          </For>
        </div>
      </Show>
    </aside>
  )
}
