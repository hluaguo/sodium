import { definePrimitive } from "@ui-sdk/core"
import { observeMotion } from "./sodium-ambient-motion"

export type FolioTurnOptions = {
  opened?: boolean
  defaultOpened?: boolean
  onOpenedChange?: (opened: boolean) => void
}

export const folioTurnPrimitive = definePrimitive({
  name: "folio-turn",
  controlled: ["opened"],
  options: {
    opened: "boolean",
    defaultOpened: "boolean",
    onOpenedChange: "callback",
  },
  state: (options: FolioTurnOptions) => ({ opened: options.opened ?? options.defaultOpened ?? false }),
  sync: (options) => (options.opened === undefined ? {} : { opened: options.opened }),
  api: (context) => {
    const setOpened = (opened: boolean) => {
      if (context.options().opened === undefined) context.store.set({ opened })
      context.options().onOpenedChange?.(opened)
    }
    return {
      open: () => setOpened(true),
      close: () => setOpened(false),
      toggle: () => setOpened(!context.store.get().opened),
    }
  },
  agent: { actions: ["open", "close", "toggle"] },
  slots: (slot) => ({
    root: slot<{}, { opened: boolean }>({
      role: "region",
      state: (state) => state,
      attrs: (state) => ({ "data-opened": state.opened ? "" : undefined }),
      bind: (el) => observeMotion(el),
    }),
    toggle: slot({
      press: ({ api }) => api.toggle(),
    }),
  }),
})
