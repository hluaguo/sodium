import { createMemo, createSignal, For, onSettled, Show } from "solid-js"
import { watchClock } from "@/lib/sodium-clock"
import { browseCities, clockFace, selectCity, type WorldClockProps } from "@/lib/sodium-world-clock"
import { Globe, isDaylight } from "./globe"
import { LocalTime } from "./local-time"
import { TimeZonePicker } from "./time-zone-picker"
import { Button } from "./button"
import "./world-clock.css"

export type { WorldClockCity, WorldClockProps } from "@/lib/sodium-world-clock"

export function WorldClock(props: WorldClockProps) {
  const [local, setLocal] = createSignal(() => props.defaultValue)
  const [now, setNow] = createSignal(() => new Date())
  const view = createMemo(() => clockFace(props.cities, props.value ?? local(), now(), props.locale))
  let root!: HTMLElement
  const select = (value: string) => {
    if (value === view()?.city.value) return
    selectCity(root, value, () => {
      if (props.value === undefined) setLocal(value)
      props.onValueChange?.(value)
    })
  }
  onSettled(() => {
    const stopClock = watchClock(setNow, { document: root.ownerDocument })
    const stopBrowsing = browseCities(root, (step) => {
      const face = view()
      if (face) select(face.at(step).value)
    })
    return () => {
      stopClock()
      stopBrowsing()
    }
  })
  const nearby = (side: "above" | "below") => (
    <div data-sd-clock-nearby={side}>
      <For each={view()?.[side]} keyed={false}>
        {(place) => (
          <Button
            type="button"
            variant="ghost"
            data-sd-clock-place={place().value}
            aria-label={"Show " + place().label}
            aria-description={place().time}
            onClick={() => select(place().value)}
          >
            <span>{place().label}</span>
            <time datetime={place().datetime}>{place().time}</time>
          </Button>
        )}
      </For>
    </div>
  )
  return (
    <section
      ref={root}
      data-slot="world-clock"
      data-sodium-block=""
      aria-label={props.label ?? "World clock"}
      data-city={view()?.city.value}
    >
      <Show when={view()} fallback={<span>No cities</span>}>
        {(face) => (
          <div data-sd-clock-layout="">
            <Globe
              latitude={face().city.latitude}
              longitude={face().city.longitude}
              at={now().getTime()}
              label={"Earth centered on " + face().city.label}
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
                    value={face().city.value}
                    at={now().getTime()}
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
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    role="img"
                    aria-label={isDaylight(face().city, now().getTime()) ? "Daylight" : "Night"}
                  >
                    <path
                      d={
                        isDaylight(face().city, now().getTime())
                          ? "M14 10a4 4 0 1 1-8 0 4 4 0 0 1 8 0M10 1v2m0 14v2M1 10h2m14 0h2M3.6 3.6 5 5m10 10 1.4 1.4M3.6 16.4 5 15M15 5l1.4-1.4"
                          : "M17.5 12.1a7.8 7.8 0 0 1-9.6-9.6 7.8 7.8 0 1 0 9.6 9.6Z"
                      }
                    />
                  </svg>
                </div>
                <LocalTime
                  timeZone={face().city.value}
                  locale={props.locale ?? "en-GB"}
                  hour12={false}
                  twoDigitHour
                  offset="none"
                />
                <div data-sd-clock-calendar="">
                  <span>{face().date}</span>
                  <span>{face().offset}</span>
                </div>
              </div>
              {nearby("below")}
            </div>
          </div>
        )}
      </Show>
    </section>
  )
}
