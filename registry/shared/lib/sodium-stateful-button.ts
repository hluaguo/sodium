import { definePrimitive } from "@ui-sdk/core"

export type ActionState = "idle" | "loading" | "success" | "error"
export type StatefulButtonProps = {
  state?: ActionState
  label?: string
  loadingLabel?: string
  successLabel?: string
  errorLabel?: string
  disabled?: boolean
  onAction?: () => void | Promise<unknown>
}
type ButtonState = { value: ActionState; disabled: boolean }

export const statefulButtonPrimitive = definePrimitive({
  name: "stateful-button",
  options: { state: "string", disabled: "boolean", onAction: "callback" },
  state: (options: Pick<StatefulButtonProps, "state" | "disabled" | "onAction">): ButtonState => ({
    value: options.state ?? "idle",
    disabled: !!options.disabled,
  }),
  sync: (options) => ({
    ...(options.state === undefined ? {} : { value: options.state }),
    disabled: !!options.disabled,
  }),
  api: (context) => {
    let pending = false
    let alive = true
    context.onDestroy(() => {
      alive = false
    })
    const set = (value: ActionState) => {
      if (alive && context.options().state === undefined) context.store.set({ value })
    }
    return {
      async run() {
        if (pending || context.options().disabled || context.store.get().value === "loading") return
        if (!context.options().onAction) return
        pending = true
        set("loading")
        try {
          await context.options().onAction?.()
          set("success")
        } catch {
          set("error")
        } finally {
          pending = false
        }
      },
    }
  },
  agent: { actions: ["run"] },
  slots: (slot) => ({
    root: slot<{}, { value: ActionState }>({
      attrs: (state) => ({
        type: "button",
        "data-state": state.value,
        disabled: state.disabled ? "" : undefined,
        "data-disabled": state.disabled ? "" : undefined,
        "aria-busy": String(state.value === "loading"),
        "aria-disabled": state.value === "loading" ? "true" : undefined,
      }),
      state: (state) => ({ value: state.value }),
      press: ({ api }) => {
        void api.run()
      },
    }),
  }),
})
