import { definePrimitive } from "@ui-sdk/core"
import { describeOffset, readClock, watchClock, type ClockOptions } from "./sodium-clock"

export type LocalTimeOptions = ClockOptions & {
  /** Place name shown after the time, like "London". */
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
  state: (_options: LocalTimeOptions) => ({ now: Date.now() }),
  api: (context) => ({
    /** Tick on minute (or second) boundaries while the document is visible. */
    watch: (document: Document) =>
      watchClock((now) => context.store.set({ now: now.getTime() }), {
        seconds: !!context.options().seconds,
        document,
      }),
  }),
  agent: { actions: [] },
  slots: (slot) => ({
    root: slot<{}, { now: number }>({
      state: (state) => ({ now: state.now }),
      bind: (el, part) => part.api.watch(el.ownerDocument),
    }),
  }),
})

/** Everything a local-time part renders, from the current instant. */
export function localTimeView(options: LocalTimeOptions, now: number) {
  const reading = readClock(options, new Date(now))
  const offset = describeOffset(reading.relativeMinutes)
  return { ...reading, offset, label: [reading.time, options.city, offset].filter(Boolean).join(", ") }
}
