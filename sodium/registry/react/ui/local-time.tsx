"use client"
import { createParts } from "@ui-sdk/react/primitive"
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
          <time data-sd-local-time-value="" dateTime={view.datetime}>
            {view.time}
          </time>
          {(props.city || props.offset !== "none") && (
            <span data-sd-local-time-place="">
              {props.city && <span data-sd-local-time-city="">{props.city}</span>}
              {props.offset !== "none" && <span data-sd-local-time-offset="">{view.offset}</span>}
            </span>
          )}
        </>
      )}
    </Root>
  )
}
