import { definePrimitive } from "@ui-sdk/core"
import { createPendingAction } from "./sodium-pending-action"

export type ActionState = "idle" | "loading" | "success" | "error"
export type ActionControlOptions = {
  state?: ActionState
  disabled?: boolean
  onAction?: () => void | Promise<unknown>
}
type ButtonState = { value: ActionState; disabled: boolean }

export const statefulButtonPrimitive = definePrimitive({
  name: "stateful-button",
  options: { state: "string", disabled: "boolean", onAction: "callback" },
  state: (options: ActionControlOptions): ButtonState => ({
    value: options.state ?? "idle",
    disabled: !!options.disabled,
  }),
  sync: (options) => ({
    ...(options.state === undefined ? {} : { value: options.state }),
    disabled: !!options.disabled,
  }),
  api: (context) => {
    let alive = true
    context.onDestroy(() => {
      alive = false
    })
    const set = (value: ActionState) => {
      if (alive && context.options().state === undefined) context.store.set({ value })
    }
    const perform = createPendingAction(
      (pending) => {
        if (pending) set("loading")
      },
      (error) => {
        if (error) set("error")
      },
    )
    return {
      async run() {
        const { disabled, onAction } = context.options()
        if (!alive || disabled || !onAction || context.store.get().value === "loading") return
        await perform(async () => {
          await onAction()
          set("success")
        })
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
