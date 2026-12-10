import { createChange, definePrimitive } from "@ui-sdk/core"
import { observeMotion } from "./sodium-ambient-motion"

export type TypeRingOptions = {
  paused?: boolean
  defaultPaused?: boolean
  onPausedChange?: (paused: boolean) => void
}

export const typeRingPrimitive = definePrimitive({
  name: "type-ring",
  options: { paused: "boolean", defaultPaused: "boolean", onPausedChange: "callback" },
  controlled: ["paused"],
  state: (options: TypeRingOptions) => ({ paused: options.paused ?? options.defaultPaused ?? false }),
  sync: (options) => (options.paused === undefined ? {} : { paused: options.paused }),
  api: (context) => {
    const change = createChange(context)
    return {
      pause: () => change("paused", true, { reason: "pause" }),
      play: () => change("paused", false, { reason: "play" }),
    }
  },
  agent: { actions: ["pause", "play"] },
  slots: (slot) => ({
    root: slot<{}, { paused: boolean }>({
      role: "group",
      attrs: (state) => ({ "data-paused": state.paused ? "" : undefined }),
      state: (state) => ({ paused: state.paused }),
      bind: (el) => observeMotion(el),
    }),
    playback: slot({ press: ({ api, store }) => (store.get().paused ? api.play() : api.pause()) }),
  }),
})
