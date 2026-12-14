import { definePrimitive } from "@ui-sdk/core"
import { describeOffset, readClock, watchClock, type ClockOptions } from "./sodium-clock"

export type LocalTimeOptions = ClockOptions & {
  city?: string
}

function reading(options: ClockOptions, now: Date) {
  const { time, datetime, relativeMinutes } = readClock(options, now)
  return { time, value: datetime, offset: describeOffset(relativeMinutes) }
}

function localTimeState(options: LocalTimeOptions) {
  const { city, timeZone, locale, hour12, twoDigitHour, seconds } = options
  return { city, timeZone, locale, hour12, twoDigitHour, seconds: !!seconds, ...reading(options, new Date()) }
}

export const localTimePrimitive = definePrimitive({
  name: "local-time",
  options: {
    timeZone: "string",
    locale: "string",
    hour12: "boolean",
    twoDigitHour: "boolean",
    seconds: "boolean",
    city: "string",
  },
  state: localTimeState,
  sync: localTimeState,
  api: () => ({}),
  agent: { actions: [] },
  slots: (slot) => ({
    root: slot<{}, { time: string; datetime: string; offset: string }>({
      attrs: (state) => ({ role: "group", "aria-label": state.city || state.timeZone || "Local time" }),
      state: (state) => ({ time: state.time, datetime: state.value, offset: state.offset }),
      bind: (el, { store }) => {
        let seconds = store.get().seconds
        const start = () =>
          watchClock((now) => store.set(reading(store.get(), now)), { seconds, document: el.ownerDocument })
        let stop = start()
        const unsubscribe = store.subscribe(() => {
          if (seconds === store.get().seconds) return
          seconds = store.get().seconds
          stop()
          stop = start()
        })
        return () => {
          unsubscribe()
          stop()
        }
      },
    }),
  }),
})
