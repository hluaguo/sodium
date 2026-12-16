"use client"
import { useLayoutEffect, useRef } from "react"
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
  const { program } = props
  const SectionHeading = `h${props.headingLevel ?? 2}` as const
  const saved = new Set(props.saved)
  const day = program.days.find((day) => day.date === props.date)
  const list = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => trackProgramDay(list.current), [program.days, day])
  return (
    <aside data-slot="schedule-navigator" aria-label="Program settings">
      <div>
        <SectionHeading data-slot="schedule-navigator-zone">Time zone</SectionHeading>
        {program.zones.length > 1 && props.onTimeZoneChange ? (
          <TimeZonePicker
            zones={program.zones}
            value={program.timeZone}
            at={day?.first ?? program.first}
            locale={program.locale}
            hour12={program.hour12}
            onValueChange={(value, details) => {
              if (!value) return details.cancel()
              if (value === program.timeZone) return
              props.onDateChange()
              props.onTimeZoneChange?.(value)
            }}
          />
        ) : (
          <span>{program.timeZone}</span>
        )}
      </div>
      {program.days.length > 1 && (
        <div ref={list} data-sd-program-days="" role="group" aria-label="Program dates">
          <Button variant="ghost" aria-label="All dates" aria-pressed={!day} onClick={() => props.onDateChange()}>
            All dates
            <span data-sd-program-count="">{program.count}</span>
          </Button>
          {program.days.map((item) => (
            <Button
              key={item.date}
              variant="ghost"
              aria-label={"Show " + item.label}
              aria-description={dayDescription(item, saved)}
              aria-pressed={day?.date === item.date}
              onClick={() => props.onDateChange(item.date)}
            >
              {item.label}
              <span data-sd-program-count="">{item.bars.length}</span>
              <span key={dayTrackKey(item, program.timeZone, saved)} data-sd-day-track="" aria-hidden="true">
                {item.bars.map((bar) => (
                  <span
                    key={bar.id}
                    data-saved={saved.has(bar.id) ? "" : undefined}
                    style={{ gridRow: bar.lane, marginInlineStart: bar.start, width: bar.width }}
                  />
                ))}
              </span>
            </Button>
          ))}
        </div>
      )}
    </aside>
  )
}
