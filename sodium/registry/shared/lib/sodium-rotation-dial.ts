import { createChange, definePrimitive } from "@ui-sdk/core"

export type RotationDialProps = {
  label?: string
  value?: number
  defaultValue?: number
  disabled?: boolean
  onValueChange?: (degrees: number) => void
}

function degrees(value: number) {
  return Number.isFinite(value) ? ((Math.round(value) % 360) + 360) % 360 : 0
}

const increments: Record<string, number> = {
  ArrowRight: 1,
  ArrowUp: 1,
  ArrowLeft: -1,
  ArrowDown: -1,
  PageUp: 15,
  PageDown: -15,
}

export const rotationDialPrimitive = definePrimitive({
  name: "rotation-dial",
  options: { value: "number", defaultValue: "number", disabled: "boolean", onValueChange: "callback" },
  controlled: ["value"],
  state: (options: Omit<RotationDialProps, "label">) => ({
    value: degrees(options.value ?? options.defaultValue ?? 0),
    disabled: !!options.disabled,
  }),
  sync: (options) => ({
    ...(options.value === undefined ? {} : { value: degrees(options.value) }),
    disabled: !!options.disabled,
  }),
  api: (context) => {
    const change = createChange(context)
    return {
      setValue(value: number) {
        if (context.options().disabled || !Number.isFinite(value)) return
        const next = degrees(value)
        if (context.store.get().value !== next) change("value", next, { reason: "rotate" })
      },
    }
  },
  agent: { actions: ["setValue"] },
  slots: (slot) => ({
    root: slot<{}, { value: number }>({
      role: "slider",
      focus: "tab-stop",
      keys: [...Object.keys(increments), "Home", "End"],
      attrs: (state) => ({
        tabindex: state.disabled ? "-1" : "0",
        "aria-disabled": String(state.disabled),
        "aria-valuemin": "0",
        "aria-valuemax": "359",
        "aria-valuenow": String(state.value),
        "aria-valuetext": `${state.value}°`,
        "data-disabled": state.disabled ? "" : undefined,
      }),
      state: (state) => ({ value: state.value }),
      on: {
        keydown: (event, { api, store }) => {
          const { key } = event as KeyboardEvent
          if (store.get().disabled) return
          if (key === "Home" || key === "End") api.setValue(key === "Home" ? 0 : 359)
          else if (Object.hasOwn(increments, key)) api.setValue(store.get().value + increments[key]!)
          else return
          event.preventDefault()
        },
      },
      bind: (el, { api, store }) => {
        const position = (event: PointerEvent) => {
          const rect = el.getBoundingClientRect()
          const x = event.clientX - rect.left - rect.width / 2
          const y = event.clientY - rect.top - rect.height / 2
          // The readout at the center has no meaningful direction.
          if (Math.hypot(x, y) >= 4) api.setValue((Math.atan2(x, -y) * 180) / Math.PI)
        }
        let pointer: number | undefined
        const start = (event: PointerEvent) => {
          if (store.get().disabled || pointer !== undefined || event.button !== 0 || !event.isPrimary) return
          event.preventDefault()
          el.focus({ preventScroll: true })
          pointer = event.pointerId
          el.setPointerCapture(pointer)
          position(event)
        }
        const move = (event: PointerEvent) => {
          if (event.pointerId === pointer) position(event)
        }
        const end = (event: PointerEvent) => {
          if (event.pointerId !== pointer) return
          if (event.type === "pointerup") position(event)
          pointer = undefined
        }
        const events = new AbortController()
        el.addEventListener("pointerdown", start, { signal: events.signal })
        el.addEventListener("pointermove", move, { signal: events.signal })
        for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const) {
          el.addEventListener(type, end, { signal: events.signal })
        }
        return () => events.abort()
      },
    }),
  }),
})
