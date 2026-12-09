import { definePrimitive } from "@ui-sdk/core"
import { observeMotion } from "./sodium-ambient-motion"

export type AuroraOptions = {
  edge?: "top" | "top-start" | "top-end" | "center"
  intensity?: "subtle" | "medium"
  paused?: boolean
  defaultPaused?: boolean
  onPausedChange?: (paused: boolean) => void
}
export const auroraPrimitive = definePrimitive({
  name: "aurora",
  controlled: ["paused"],
  options: {
    edge: "string",
    intensity: "string",
    paused: "boolean",
    defaultPaused: "boolean",
    onPausedChange: "callback",
  },
  state: (options: AuroraOptions) => ({
    paused: options.paused ?? options.defaultPaused ?? false,
    edge: options.edge ?? "top",
    intensity: options.intensity ?? "medium",
  }),
  sync: (options) => ({
    ...(options.paused === undefined ? {} : { paused: options.paused }),
    edge: options.edge ?? "top",
    intensity: options.intensity ?? "medium",
  }),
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
      attrs: (state) => ({
        "data-edge": state.edge,
        "data-intensity": state.intensity,
        "data-paused": state.paused ? "" : undefined,
      }),
      state: (state) => ({ paused: state.paused }),
      bind: (el) => observeMotion(el),
    }),
  }),
})
