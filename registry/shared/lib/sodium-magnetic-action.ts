import { definePrimitive } from "@ui-sdk/core"

type MagneticOptions = { disabled?: boolean; strength?: number; onAction?: () => void }
export type MagneticActionProps = MagneticOptions & { label: string; variant?: "primary" | "outline" | "secondary" }

export const magneticActionPrimitive = definePrimitive({
  name: "magnetic-action",
  options: { disabled: "boolean", strength: "number", onAction: "callback" },
  state: (options: MagneticOptions) => ({ disabled: !!options.disabled }),
  sync: (options) => ({ disabled: !!options.disabled }),
  api: (context) => ({
    press() {
      if (!context.options().disabled) context.options().onAction?.()
    },
    strength: () => Math.min(0.35, Math.max(0, context.options().strength ?? 0.2)),
  }),
  agent: { actions: [] },
  slots: (slot) => ({
    root: slot({
      attrs: (state) => ({
        type: "button",
        disabled: state.disabled ? "" : undefined,
        "data-disabled": state.disabled ? "" : undefined,
      }),
      press: ({ api }) => api.press(),
      bind: (el, { api, store }) => {
        const reset = () => {
          el.style.removeProperty("--sd-mag-x")
          el.style.removeProperty("--sd-mag-y")
          delete el.dataset.tracking
        }
        const move = (event: PointerEvent) => {
          if (
            store.get().disabled ||
            event.pointerType !== "mouse" ||
            matchMedia("(prefers-reduced-motion: reduce)").matches
          ) {
            reset()
            return
          }
          const rect = el.getBoundingClientRect()
          const strength = api.strength()
          const clamp = (value: number) => Math.max(-8, Math.min(8, value))
          el.style.setProperty("--sd-mag-x", clamp((event.clientX - rect.left - rect.width / 2) * strength) + "px")
          el.style.setProperty("--sd-mag-y", clamp((event.clientY - rect.top - rect.height / 2) * strength) + "px")
          el.dataset.tracking = ""
        }
        el.addEventListener("pointermove", move)
        el.addEventListener("pointerleave", reset)
        el.addEventListener("pointercancel", reset)
        el.addEventListener("blur", reset)
        const dispose = store.subscribe(() => {
          if (store.get().disabled) reset()
        })
        return () => {
          dispose()
          reset()
          el.removeEventListener("pointermove", move)
          el.removeEventListener("pointerleave", reset)
          el.removeEventListener("pointercancel", reset)
          el.removeEventListener("blur", reset)
        }
      },
    }),
  }),
})
