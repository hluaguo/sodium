import { definePrimitive } from "@ui-sdk/core"
import { observeMotion } from "./sodium-ambient-motion"

export type SlatRevealOptions = {
  revealed?: boolean
  defaultRevealed?: boolean
  onRevealedChange?: (revealed: boolean) => void
}

export function slatIndices(count = 8) {
  return Array.from({ length: Math.max(2, Math.min(12, Math.trunc(count) || 8)) }, (_, index) => index)
}

export const slatRevealPrimitive = definePrimitive({
  name: "slat-reveal",
  controlled: ["revealed"],
  options: {
    revealed: "boolean",
    defaultRevealed: "boolean",
    onRevealedChange: "callback",
  },
  state: (options: SlatRevealOptions) => ({ revealed: options.revealed ?? options.defaultRevealed ?? false }),
  sync: (options) => (options.revealed === undefined ? {} : { revealed: options.revealed }),
  api: (context) => {
    const setRevealed = (revealed: boolean) => {
      if (context.options().revealed === undefined) context.store.set({ revealed })
      context.options().onRevealedChange?.(revealed)
    }
    return {
      reveal: () => setRevealed(true),
      reset: () => setRevealed(false),
      toggle: () => setRevealed(!context.store.get().revealed),
    }
  },
  agent: { actions: ["reveal", "reset", "toggle"] },
  slots: (slot) => ({
    root: slot<{}, { revealed: boolean }>({
      role: "region",
      state: (state) => state,
      attrs: (state) => ({ "data-revealed": state.revealed ? "" : undefined }),
      bind: (el) => observeMotion(el),
    }),
    toggle: slot({
      press: ({ api }) => api.toggle(),
    }),
  }),
})
