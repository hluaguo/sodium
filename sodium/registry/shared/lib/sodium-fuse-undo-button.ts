import { definePrimitive, elements } from "@ui-sdk/core"

export type FuseUndoButtonProps = {
  label?: string
  undoLabel?: string
  committedLabel?: string
  duration?: number
  resetKey?: number
  disabled?: boolean
  onArm?: () => void
  onCommit?: () => void
  onCancel?: () => void
  onReset?: () => void
}
type FuseState = { value: "idle" | "armed" | "committed"; disabled: boolean; cycle: number }

export const fuseUndoPrimitive = definePrimitive({
  name: "fuse-undo-button",
  options: {
    duration: "number",
    resetKey: "number",
    disabled: "boolean",
    onArm: "callback",
    onCommit: "callback",
    onCancel: "callback",
    onReset: "callback",
  },
  state: (
    options: Pick<
      FuseUndoButtonProps,
      "duration" | "resetKey" | "disabled" | "onArm" | "onCommit" | "onCancel" | "onReset"
    >,
  ): FuseState => ({ value: "idle", disabled: !!options.disabled, cycle: 0 }),
  sync: (options) => ({ disabled: !!options.disabled }),
  api: (context) => {
    let timer: ReturnType<typeof setTimeout> | undefined
    let resetKey = context.options().resetKey
    const clear = () => clearTimeout(timer)
    const restoreFocus = () => {
      const confirm = elements(context, "confirmButton")[0]?.el
      if (confirm && confirm.ownerDocument.activeElement === confirm) elements(context, "trigger")[0]?.el.focus()
    }
    const reset = () => {
      clear()
      restoreFocus()
      context.store.set({ value: "idle" })
      context.options().onReset?.()
    }
    const cancel = () => {
      if (context.store.get().value !== "armed") return
      reset()
      context.options().onCancel?.()
    }
    const confirm = () => {
      if (context.store.get().value !== "armed" || context.options().disabled) return
      clear()
      restoreFocus()
      context.store.set({ value: "committed" })
      context.options().onCommit?.()
    }
    const arm = () => {
      if (context.store.get().value !== "idle" || context.options().disabled) return
      context.store.set({ value: "armed", cycle: context.store.get().cycle === 1 ? 2 : 1 })
      timer = setTimeout(confirm, Math.max(0, context.options().duration ?? 5000))
      context.options().onArm?.()
    }
    context.onOptions((options) => {
      if (options.resetKey !== resetKey) {
        resetKey = options.resetKey
        reset()
      }
      if (options.disabled) cancel()
    })
    context.onDestroy(clear)
    return {
      arm,
      cancel,
      confirm,
      reset,
      toggle() {
        if (context.store.get().value === "armed") cancel()
        else arm()
      },
    }
  },
  agent: { actions: ["arm", "cancel", "confirm", "reset"] },
  slots: (slot) => ({
    root: slot<{}, { value: FuseState["value"] }>({
      attrs: (state) => ({
        "data-state": state.value,
        "data-cycle": state.cycle ? String(state.cycle) : undefined,
        "data-disabled": state.disabled ? "" : undefined,
      }),
      state: (state) => ({ value: state.value }),
      on: {
        keydown: (event, { api }) => {
          const key = (event as KeyboardEvent).key
          if (key === "Escape") api.cancel()
          if (key === "End") {
            event.preventDefault()
            api.confirm()
          }
        },
      },
    }),
    trigger: slot({
      attrs: (state) => ({
        type: "button",
        disabled: state.disabled ? "" : undefined,
        "aria-disabled": state.value === "committed" ? "true" : undefined,
      }),
      press: ({ api }) => api.toggle(),
    }),
    confirmButton: slot({
      attrs: (state) => ({ type: "button", disabled: state.disabled || state.value !== "armed" ? "" : undefined }),
      press: ({ api }) => api.confirm(),
    }),
  }),
})
