import { Show } from "solid-js"
import { createParts } from "@ui-sdk/solid/primitive"
import { localTimePrimitive, type LocalTimeOptions } from "@/lib/sodium-local-time"
import "./local-time.css"

const { Root } = createParts(localTimePrimitive, { root: "span" })

export type LocalTimeProps = LocalTimeOptions & {
  offset?: "hover" | "always" | "none"
}

export function LocalTime(props: LocalTimeProps) {
  return (
    <Root
      timeZone={props.timeZone}
      locale={props.locale}
      hour12={props.hour12}
      twoDigitHour={props.twoDigitHour}
      seconds={props.seconds}
      city={props.city}
      data-offset={props.offset ?? "hover"}
    >
      {(view) => (
        <>
          <time data-sd-local-time-value="" datetime={view.datetime}>
            {view.time}
          </time>
          <Show when={props.city || props.offset !== "none"}>
            <span data-sd-local-time-place="">
              <Show when={props.city}>
                <span data-sd-local-time-city="">{props.city}</span>
              </Show>
              <Show when={props.offset !== "none"}>
                <span data-sd-local-time-offset="">{view.offset}</span>
              </Show>
            </span>
          </Show>
        </>
      )}
    </Root>
  )
}
