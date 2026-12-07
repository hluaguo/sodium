import { createChange, definePrimitive, type ChangeDetails } from "@ui-sdk/core"

export type StepperCounterReason = "increment" | "decrement" | "set-value" | "step-key"
export type StepperCounterOptions = {
  value?: number
  defaultValue?: number
  min?: number
  max?: number
  step?: number
  disabled?: boolean
  onValueChange?: (value: number, details: ChangeDetails<StepperCounterReason>) => void
}

function bounds(options: StepperCounterOptions) {
  const min = Number.isFinite(options.min) ? options.min! : 0
  const max = Math.max(min, Number.isFinite(options.max) ? options.max! : 100)
  const step = Number.isFinite(options.step) && options.step! > 0 ? options.step! : 1
  return { min, max, step, disabled: !!options.disabled }
}

function clamp(value: number, { min, max, step }: ReturnType<typeof bounds>) {
  if (value >= max) return max
  if (value <= min) return min
  return Math.min(max, Math.max(min, Number((min + Math.round((value - min) / step) * step).toPrecision(12))))
}

export const stepperCounterPrimitive = definePrimitive({
  name: "stepper-counter",
  options: { value: "number", defaultValue: "number", min: "number", max: "number", step: "number", disabled: "boolean", onValueChange: "callback" },
  controlled: ["value"],
  state: (options: StepperCounterOptions) => {
    const range = bounds(options)
    const initial = options.value ?? options.defaultValue ?? range.min
    const value = clamp(Number.isFinite(initial) ? initial : range.min, range)
    return { ...range, value }
  },
  sync: (options) => ({ ...bounds(options), ...(options.value !== undefined && Number.isFinite(options.value) ? { value: clamp(options.value, bounds(options)) } : {}) }),
  api: (context) => {
    const change = createChange(context)
    context.onOptions(() => {
      const state = context.store.get()
      if (context.options().value !== undefined) return
      const value = clamp(state.value, state)
      if (value !== state.value) context.store.set({ value })
    })
    const set = (value: number, reason: StepperCounterReason, event?: Event) => {
      const state = context.store.get()
      if (state.disabled || !Number.isFinite(value)) return false
      const next = clamp(value, state)
      return next !== state.value && change("value", next, { reason, event })
    }
    const step = (direction: number, reason: StepperCounterReason, event?: Event) => {
      const state = context.store.get()
      // A non-grid-aligned max can be reached; stepping down returns to the grid.
      const next = direction < 0 && state.value === state.max
        ? state.min + (Math.ceil((state.max - state.min) / state.step - 1e-10) - 1) * state.step
        : state.value + direction * state.step
      return set(next, reason, event)
    }
    return {
      setValue: (value: number) => set(value, "set-value"),
      increment: (event?: Event) => step(1, "increment", event),
      decrement: (event?: Event) => step(-1, "decrement", event),
      keydown(event: KeyboardEvent) {
        const state = context.store.get()
        switch (event.key) {
          case "ArrowUp": case "ArrowRight": event.preventDefault(); step(1, "step-key", event); break
          case "ArrowDown": case "ArrowLeft": event.preventDefault(); step(-1, "step-key", event); break
          case "Home": event.preventDefault(); set(state.min, "step-key", event); break
          case "End": event.preventDefault(); set(state.max, "step-key", event); break
        }
      },
    }
  },
  agent: { actions: ["increment", "decrement", "setValue"] },
  slots: (slot) => ({
    root: slot({
      role: "group",
      attrs: (state) => ({ "data-disabled": state.disabled ? "" : undefined }),
      state: (state) => ({ value: state.value, min: state.min, max: state.max, step: state.step, disabled: state.disabled }),
    }),
    counter: slot<{}, { value: number }>({
      role: "spinbutton",
      focus: "tab-stop",
      keys: ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"],
      attrs: (state) => ({
        tabindex: state.disabled ? "-1" : "0",
        "aria-valuenow": String(state.value), "aria-valuemin": String(state.min), "aria-valuemax": String(state.max),
        "aria-disabled": state.disabled ? "true" : undefined,
      }),
      state: (state) => ({ value: state.value }),
      on: { keydown: (event, { api }) => api.keydown(event as KeyboardEvent) },
      bind: (el, { store }) => {
        // Set the CSS direction and restart the roll only when the numeric value changes.
        let previous = store.get().value
        let toggle = false
        return store.subscribe(() => {
          const next = store.get().value
          if (next === previous) return
          el.style.setProperty("--sd-counter-direction", next > previous ? "1" : "-1")
          el.style.setProperty("--sd-counter-previous", JSON.stringify(String(previous)))
          toggle = !toggle
          el.dataset.roll = toggle ? "a" : "b"
          previous = next
        })
      },
    }),
    decrement: slot({
      attrs: (state) => ({
        type: "button", disabled: state.disabled ? "" : undefined,
        "aria-disabled": state.disabled || state.value <= state.min ? "true" : undefined,
        "data-bound": state.value <= state.min ? "" : undefined,
      }),
      press: ({ api }, event) => { api.decrement(event) },
    }),
    increment: slot({
      attrs: (state) => ({
        type: "button", disabled: state.disabled ? "" : undefined,
        "aria-disabled": state.disabled || state.value >= state.max ? "true" : undefined,
        "data-bound": state.value >= state.max ? "" : undefined,
      }),
      press: ({ api }, event) => { api.increment(event) },
    }),
  }),
})
