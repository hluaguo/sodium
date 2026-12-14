import { definePrimitive } from "@ui-sdk/core"

export type SlideControlOptions = {
  disabled?: boolean
  threshold?: number
  resetKey?: number
  onConfirm?: () => void
  onReset?: () => void
}
type SlideState = { value: number; confirmed: boolean; dragging: boolean; disabled: boolean }

export const slideToConfirmPrimitive = definePrimitive({
  name: "slide-to-confirm",
  options: { disabled: "boolean", threshold: "number", resetKey: "number", onConfirm: "callback", onReset: "callback" },
  state: (options: SlideControlOptions): SlideState => ({
    value: 0,
    confirmed: false,
    dragging: false,
    disabled: !!options.disabled,
  }),
  sync: (options) => ({ disabled: !!options.disabled }),
  api: (context) => {
    let resetKey = context.options().resetKey
    const reset = () => {
      const confirmed = context.store.get().confirmed
      context.store.set({ value: 0, confirmed: false, dragging: false })
      if (confirmed) context.options().onReset?.()
    }
    const available = () => !context.options().disabled && !context.store.get().confirmed
    const confirm = () => {
      if (!available()) return
      context.store.set({ value: 100, confirmed: true, dragging: false })
      context.options().onConfirm?.()
    }
    const advance = (amount: number) => {
      if (!available()) return
      const value = Math.min(100, Math.max(0, context.store.get().value + amount))
      if (value === 100) confirm()
      else context.store.set({ value })
    }
    context.onOptions((options) => {
      if (options.resetKey !== resetKey) {
        resetKey = options.resetKey
        reset()
      }
      if (options.disabled && !context.store.get().confirmed) reset()
    })
    return {
      reset,
      confirm,
      advance,
      available,
      start() {
        if (available()) context.store.set({ dragging: true })
      },
      move(value: number) {
        if (available() && context.store.get().dragging) context.store.set({ value: Math.max(0, Math.min(100, value)) })
      },
      release(cancelled = false) {
        if (!context.store.get().dragging) return
        if (!cancelled && context.store.get().value >= Math.max(1, Math.min(100, context.options().threshold ?? 90)))
          confirm()
        else reset()
      },
    }
  },
  agent: { actions: ["confirm", "reset"] },
  slots: (slot) => ({
    root: slot<{}, { value: number; confirmed: boolean }>({
      role: "slider",
      focus: "tab-stop",
      keys: ["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown", "Home", "End", "Enter", " ", "Escape"],
      attrs: (state) => ({
        tabindex: state.disabled ? "-1" : "0",
        "aria-disabled": String(state.disabled),
        "aria-valuemin": "0",
        "aria-valuemax": "100",
        "aria-valuenow": String(Math.round(state.value)),
        "aria-valuetext": state.confirmed ? "Confirmed" : Math.round(state.value) + "%",
        "data-state": state.confirmed ? "confirmed" : state.dragging ? "dragging" : "idle",
        "data-disabled": state.disabled ? "" : undefined,
      }),
      state: (state) => ({ value: Math.round(state.value), confirmed: state.confirmed }),
      on: {
        keydown: (event, { api }) => {
          const key = (event as KeyboardEvent).key
          if (!["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown", "Home", "End", "Enter", " ", "Escape"].includes(key))
            return
          event.preventDefault()
          if (key === "Escape" || key === "Home") api.reset()
          else if (key === "End" || key === "Enter" || key === " ") api.confirm()
          else api.advance(key === "ArrowRight" || key === "ArrowUp" ? 20 : -20)
        },
      },
      bind: (el, { api, store }) => {
        let pointer: number | undefined
        let startX = 0
        let startValue = 0
        let travel = 1
        const down = (event: PointerEvent) => {
          if (
            !api.available() ||
            pointer !== undefined ||
            event.button !== 0 ||
            !(event.target as Element).closest("[data-sd-slide-thumb]")
          )
            return
          event.preventDefault()
          el.focus()
          pointer = event.pointerId
          startX = event.clientX
          startValue = store.get().value
          const track = el.querySelector("[data-sd-slide-travel]")
          const thumb = el.querySelector("[data-sd-slide-thumb]")
          travel = Math.max(
            1,
            track?.getBoundingClientRect().width ??
              el.getBoundingClientRect().width - (thumb?.getBoundingClientRect().width ?? 0),
          )
          el.setPointerCapture(pointer)
          api.start()
        }
        const move = (event: PointerEvent) => {
          if (pointer === event.pointerId) api.move(startValue + ((event.clientX - startX) / travel) * 100)
        }
        const finish = (event: PointerEvent) => {
          if (pointer !== event.pointerId) return
          if (event.type === "pointerup") move(event)
          pointer = undefined
          api.release(event.type !== "pointerup")
        }
        el.addEventListener("pointerdown", down)
        el.addEventListener("pointermove", move)
        el.addEventListener("pointerup", finish)
        el.addEventListener("pointercancel", finish)
        el.addEventListener("lostpointercapture", finish)
        return () => {
          el.removeEventListener("pointerdown", down)
          el.removeEventListener("pointermove", move)
          el.removeEventListener("pointerup", finish)
          el.removeEventListener("pointercancel", finish)
          el.removeEventListener("lostpointercapture", finish)
        }
      },
    }),
  }),
})
