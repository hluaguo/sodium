import { definePrimitive } from "@ui-sdk/core"

export type Status = "idle" | "running" | "success" | "warning" | "error"

export const statusIndicatorPrimitive = definePrimitive({
  name: "status-indicator",
  options: { value: "string" },
  controlled: ["value"],
  state: (options: { value?: Status }) => ({ value: options.value ?? "idle" }),
  sync: (options) => ({ value: options.value ?? "idle" }),
  api: () => ({}),
  agent: { actions: [] },
  slots: (slot) => ({
    root: slot({ attrs: (state) => ({ "data-status": state.value }) }),
  }),
})

export const statusLabels: Record<Status, string> = {
  idle: "Idle",
  running: "In progress",
  success: "Completed",
  warning: "Needs attention",
  error: "Failed",
}
