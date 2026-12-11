"use client"
import { createParts } from "@ui-sdk/react/primitive"
import { localTimePrimitive, localTimeView, type LocalTimeOptions } from "@/lib/sodium-local-time"
import "./local-time.css"

const { Root } = createParts(localTimePrimitive, { root: "span" })

export type LocalTimeProps = LocalTimeOptions & {
  /** When the difference from the viewer's time shows: on hover (default), always, or never. */
  offset?: "hover" | "always" | "none"
}

/** The current time somewhere, with its place and the difference from the viewer's own time. */
export function LocalTime(props: LocalTimeProps) {
  return (
    <Root
      timeZone={props.timeZone}
      locale={props.locale}
      hour12={props.hour12}
      seconds={props.seconds}
      city={props.city}
      data-offset={props.offset ?? "hover"}
    >
      {(state) => {
        const view = localTimeView(props, state.now)
        return (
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
        )
      }}
    </Root>
  )
}
