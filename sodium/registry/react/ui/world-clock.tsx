"use client"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { watchClock } from "@/lib/sodium-clock"
import { browseCities, clockFace, selectCity, type WorldClockProps } from "@/lib/sodium-world-clock"
import { Globe, isDaylight } from "./globe"
import { LocalTime } from "./local-time"
import { TimeZonePicker } from "./time-zone-picker"
import { Button } from "./button"
import "./world-clock.css"

export type { WorldClockCity, WorldClockProps } from "@/lib/sodium-world-clock"

export function WorldClock(props: WorldClockProps) {
  const [local, setLocal] = useState(props.defaultValue)
  const [now, setNow] = useState(() => new Date())
  const face = clockFace(props.cities, props.value ?? local, now, props.locale)
  const root = useRef<HTMLElement>(null)
  const select = (value: string) => {
    if (value === face?.city.value) return
    selectCity(root.current, value, () => {
      if (props.value === undefined) setLocal(value)
      props.onValueChange?.(value)
    })
  }
  const move = useRef<(step: number) => void>(() => {})
  useLayoutEffect(() => {
    move.current = (step) => {
      if (face) select(face.at(step).value)
    }
  })
  useEffect(() => {
    const stopClock = watchClock(setNow, { document: root.current!.ownerDocument })
    const stopBrowsing = browseCities(root.current!, (step) => move.current(step))
    return () => {
      stopClock()
      stopBrowsing()
    }
  }, [])
  const nearby = (side: "above" | "below") => (
    <div data-sd-clock-nearby={side}>
      {face?.[side].map((place, index) => (
        <Button
          key={index}
          type="button"
          variant="ghost"
          data-sd-clock-place={place.value}
          aria-label={"Show " + place.label}
          aria-description={place.time}
          onClick={() => select(place.value)}
        >
          <span>{place.label}</span>
          <time dateTime={place.datetime}>{place.time}</time>
        </Button>
      ))}
    </div>
  )
  return (
    <section
      ref={root}
      data-slot="world-clock"
      data-sodium-block=""
      aria-label={props.label ?? "World clock"}
      data-city={face?.city.value}
    >
      {face ? (
        <div data-sd-clock-layout="">
          <Globe
            latitude={face.city.latitude}
            longitude={face.city.longitude}
            at={now.getTime()}
            label={"Earth centered on " + face.city.label}
          />
          <div data-sd-clock-cities="">
            {nearby("above")}
            <div data-sd-clock-face="">
              <div data-sd-clock-selector="">
                <TimeZonePicker
                  zones={props.cities}
                  label="Find city"
                  selectOnFocus
                  placeholder="Find city"
                  value={face.city.value}
                  at={now.getTime()}
                  hour12={false}
                  locale={props.locale ?? "en-GB"}
                  onValueChange={(value, details) => {
                    if (value) select(value)
                    else details.cancel()
                  }}
                />
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  role="img"
                  aria-label={isDaylight(face.city, now.getTime()) ? "Daylight" : "Night"}
                >
                  <path
                    d={
                      isDaylight(face.city, now.getTime())
                        ? "M14 10a4 4 0 1 1-8 0 4 4 0 0 1 8 0M10 1v2m0 14v2M1 10h2m14 0h2M3.6 3.6 5 5m10 10 1.4 1.4M3.6 16.4 5 15M15 5l1.4-1.4"
                        : "M17.5 12.1a7.8 7.8 0 0 1-9.6-9.6 7.8 7.8 0 1 0 9.6 9.6Z"
                    }
                  />
                </svg>
              </div>
              <LocalTime
                timeZone={face.city.value}
                locale={props.locale ?? "en-GB"}
                hour12={false}
                twoDigitHour
                offset="none"
              />
              <div data-sd-clock-calendar="">
                <span>{face.date}</span>
                <span>{face.offset}</span>
              </div>
            </div>
            {nearby("below")}
          </div>
        </div>
      ) : (
        <span>No cities</span>
      )}
    </section>
  )
}
