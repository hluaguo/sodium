import { definePrimitive } from "@ui-sdk/core"
import { observeMotion } from "./sodium-ambient-motion"

export type PerspectiveGridOptions = {
  paused?: boolean
  defaultPaused?: boolean
  onPausedChange?: (paused: boolean) => void
}

export const perspectiveGridPrimitive = definePrimitive({
  name: "perspective-grid",
  controlled: ["paused"],
  options: {
    paused: "boolean",
    defaultPaused: "boolean",
    onPausedChange: "callback",
  },
  state: (options: PerspectiveGridOptions) => ({
    paused: options.paused ?? options.defaultPaused ?? false,
  }),
  sync: (options) => (options.paused === undefined ? {} : { paused: options.paused }),
  api: (context) => {
    const change = (paused: boolean) => {
      if (context.options().paused === undefined) context.store.set({ paused })
      context.options().onPausedChange?.(paused)
    }
    return { pause: () => change(true), play: () => change(false) }
  },
  agent: { actions: ["pause", "play"] },
  slots: (slot) => ({
    root: slot<{}, { paused: boolean }>({
      role: "group",
      attrs: (state) => ({ "data-paused": state.paused ? "" : undefined }),
      state: (state) => ({ paused: state.paused }),
      bind: (el) => observeMotion(el),
    }),
  }),
})
