import { bindHold, definePrimitive } from "@ui-sdk/core"

type HoldOptions = { disabled?: boolean; onConfirm?: () => void }
type HoldState = { value: "idle" | "holding" | "confirmed" | "armed"; disabled: boolean }

const HOLD_MS = 900
export const holdToConfirmPrimitive = definePrimitive({
  name: "hold-to-confirm",
  options: { disabled: "boolean", onConfirm: "callback" },
  state: (options: HoldOptions): HoldState => ({ value: "idle", disabled: !!options.disabled }),
  sync: (options) => ({ disabled: !!options.disabled }),
  api: (context) => {
    let virtualTimer: ReturnType<typeof setTimeout> | undefined
    let holding = false
    const clearVirtual = () => {
      clearTimeout(virtualTimer)
      virtualTimer = undefined
    }
    const cancel = () => {
      clearVirtual()
      holding = false
      if (context.store.get().value !== "confirmed") context.store.set({ value: "idle" })
    }
    const confirm = () => {
      clearVirtual()
      holding = false
      if (context.options().disabled) {
        cancel()
        return
      }
      context.store.set({ value: "confirmed" })
      context.options().onConfirm?.()
    }
    context.onOptions((options) => {
      if (options.disabled) cancel()
    })
    context.onDestroy(clearVirtual)
    return {
      start(event: Event) {
        if (!event.isTrusted || context.options().disabled) return false
        clearVirtual()
        holding = true
        context.store.set({ value: "holding" })
        return true
      },
      finish() {
        if (holding) confirm()
      },
      cancel,
      disabled: () => !!context.options().disabled,
      // A screen reader can emit a trusted virtual click rather than a sustained key.
      // Two trusted activations are required. Synthetic agent clicks never confirm.
      activate(event: Event) {
        if (!event.isTrusted || (event as MouseEvent).detail !== 0 || context.options().disabled || holding) return
        if (context.store.get().value === "armed") confirm()
        else {
          clearVirtual()
          context.store.set({ value: "armed" })
          virtualTimer = setTimeout(cancel, 5000)
        }
      },
    }
  },
  agent: { actions: [] },
  slots: (slot) => ({
    root: slot<{}, { value: HoldState["value"] }>({
      attrs: (state) => ({
        type: "button",
        disabled: state.disabled ? "" : undefined,
        "data-state": state.value,
        "data-disabled": state.disabled ? "" : undefined,
      }),
      state: (state) => ({ value: state.value }),
      press: { none: "Requires a sustained hold or trusted virtual activation." },
      bind: (el, { api }) =>
        bindHold(el, {
          delay: HOLD_MS,
          disabled: api.disabled,
          onPress: ({ event }) => api.start(event),
          onHold: () => api.finish(),
          onEnd: () => api.cancel(),
        }),
      on: {
        click: (event, { api }) => api.activate(event),
        blur: (_event, { api }) => api.cancel(),
        keydown: (event, { api }) => {
          if ((event as KeyboardEvent).key === "Escape") api.cancel()
        },
      },
    }),
  }),
})
