import { createChange, definePrimitive, elements, type ChangeDetails } from "@ui-sdk/core"
import { flip } from "./sodium-flip"

export type PlanStepStatus = "pending" | "running" | "complete" | "error" | "skipped"
export type PlanStep = { id: string; title: string; detail?: string; status?: PlanStepStatus }
export type PlanChangeReason = "reorder" | "remove" | "restore"
type PlanOptions = {
  steps?: PlanStep[]
  value?: string[]
  defaultValue?: string[]
  editable?: boolean
  onValueChange?: (value: string[], details: ChangeDetails<PlanChangeReason>) => void
}
type PlanState = { value: string[]; removed: string[]; editable: boolean }

const ids = (steps?: PlanStep[]) => (steps ?? []).map((step) => step.id)

/**
 * A plan's order. `value` is the ordered ids of the steps that will run;
 * removed steps are kept aside so they can be restored. While `editable`,
 * people and agents can reorder and remove steps; afterwards the order is fixed.
 */
export const planPrimitive = definePrimitive({
  name: "plan",
  options: { steps: "value", value: "value", defaultValue: "value", editable: "boolean", onValueChange: "callback" },
  controlled: ["value"],
  state: (options: PlanOptions): PlanState => ({
    value: options.value ?? options.defaultValue ?? ids(options.steps),
    removed: [],
    editable: !!options.editable,
  }),
  sync: (options) => ({
    ...(options.value === undefined ? {} : { value: options.value }),
    editable: !!options.editable,
  }),
  api: (context) => {
    const change = createChange(context)
    const steps = () => context.options().steps ?? []
    const title = (id: string) => steps().find((step) => step.id === id)?.title ?? id
    const order = () => context.store.get().value
    // New steps from the app join the end of an uncontrolled plan; vanished ones leave it.
    context.onOptions((options) => {
      if (options.value !== undefined) return
      const known = ids(options.steps)
      const { value, removed } = context.store.get()
      const next = [
        ...value.filter((id) => known.includes(id)),
        ...known.filter((id) => !value.includes(id) && !removed.includes(id)),
      ]
      if (next.join("\u0000") !== value.join("\u0000")) context.store.set({ value: next })
    })
    const resolve = (ref: string) => {
      const value = order()
      if (value.includes(ref)) return ref
      const match = steps().find(
        (step) => step.title.toLowerCase() === String(ref).toLowerCase() && value.includes(step.id),
      )
      if (match) return match.id
      throw new Error(`No step "${ref}". Steps: ${value.map(title).join(", ")}.`)
    }
    const editable = () => {
      if (!context.store.get().editable) throw new Error("The plan is running, so its steps can't change.")
    }
    const rows = () => elements(context, "step")
    const moveTo = (ref: string, position: number, event?: Event) => {
      editable()
      const id = resolve(ref)
      const value = order().filter((step) => step !== id)
      const index = Math.min(Math.max(Math.round(position) - 1, 0), value.length)
      value.splice(index, 0, id)
      if (value.join("\u0000") === order().join("\u0000")) return false
      return flip(rows(), () => change("value", value, { reason: "reorder", event }))
    }
    return {
      /** Steps in their current order, for agents. */
      items: () => order().map((id, index) => ({ value: id, label: title(id), position: index + 1 })),
      /** Move a step (by id or title) to a 1-based position. */
      moveStep: (step: string, position: number) => moveTo(step, position),
      moveUp: (id: string, event?: Event) => moveTo(id, order().indexOf(id), event),
      moveDown: (id: string, event?: Event) => moveTo(id, order().indexOf(id) + 2, event),
      removeStep: (step: string, event?: Event) => {
        editable()
        const id = resolve(step)
        const done = flip(rows(), () =>
          change(
            "value",
            order().filter((item) => item !== id),
            { reason: "remove", event },
          ),
        )
        if (done) context.store.set({ removed: [...context.store.get().removed, id] })
        return done
      },
      restoreSteps: (event?: Event) => {
        editable()
        const { removed } = context.store.get()
        if (!removed.length) return false
        const known = ids(steps())
        const value = known.filter((id) => order().includes(id) || removed.includes(id))
        const done = flip(rows(), () => change("value", value, { reason: "restore", event }))
        if (done) context.store.set({ removed: [] })
        return done
      },
    }
  },
  agent: { actions: ["moveStep", "removeStep", "restoreSteps"], items: (api) => api.items() },
  slots: (slot) => ({
    root: slot<{}, { value: string[]; removed: number; editable: boolean }>({
      attrs: (state) => ({ "data-editable": state.editable ? "" : undefined }),
      state: (state) => ({ value: state.value, removed: state.removed.length, editable: state.editable }),
    }),
    step: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => ({ "data-position": String(state.value.indexOf(part.key) + 1) }),
    }),
    moveUp: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => ({
        type: "button",
        "aria-disabled": state.value.indexOf(part.key) <= 0 ? "true" : undefined,
      }),
      press: ({ api, key }, event) => {
        api.moveUp(key, event)
      },
    }),
    moveDown: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => ({
        type: "button",
        "aria-disabled": state.value.indexOf(part.key) >= state.value.length - 1 ? "true" : undefined,
      }),
      press: ({ api, key }, event) => {
        api.moveDown(key, event)
      },
    }),
    remove: slot<{ value: string }>({
      props: { value: "string" },
      attrs: () => ({ type: "button" }),
      press: ({ api, key }, event) => {
        api.removeStep(key, event)
      },
    }),
    restore: slot({
      present: (state) => state.editable && state.removed.length > 0,
      attrs: () => ({ type: "button" }),
      press: ({ api }, event) => {
        api.restoreSteps(event)
      },
    }),
  }),
})
