import { definePrimitive } from "@ui-sdk/core"
import { describeOffset, readClock, watchClock, type ClockOptions } from "./sodium-clock"

export type LocalTimeOptions = ClockOptions & {
  city?: string
}

export const localTimePrimitive = definePrimitive({
  name: "local-time",
  options: {
    timeZone: "string",
    locale: "string",
    hour12: "boolean",
    seconds: "boolean",
    city: "string",
  },
  state: (options: LocalTimeOptions) => ({ now: Date.now(), seconds: !!options.seconds }),
  sync: (options) => ({ seconds: !!options.seconds }),
  api: () => ({}),
  agent: { actions: [] },
  slots: (slot) => ({
    root: slot<{}, { now: number }>({
      state: (state) => ({ now: state.now }),
      bind: (el, { store }) => {
        let seconds = store.get().seconds
        const start = () =>
          watchClock((now) => store.set({ now: now.getTime() }), { seconds, document: el.ownerDocument })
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

export function localTimeView(options: LocalTimeOptions, now: number) {
  const reading = readClock(options, new Date(now))
  const offset = describeOffset(reading.relativeMinutes)
  return { ...reading, offset, label: [reading.time, options.city, offset].filter(Boolean).join(", ") }
}
