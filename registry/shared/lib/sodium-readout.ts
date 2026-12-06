import { definePrimitive } from "@ui-sdk/core"

/**
 * A read-only primitive: it publishes one status string to the agent bridge
 * (`value`) and mirrors it as `data-status`, so agents can see what a tool
 * call, command or background run is doing without being able to change it.
 */
export function defineReadout(name: string) {
  return definePrimitive({
    name,
    options: { value: "string" },
    controlled: ["value"],
    state: (options: { value?: string }) => ({ value: options.value ?? "" }),
    sync: (options) => ({ value: options.value ?? "" }),
    api: () => ({}),
    agent: { actions: [] },
    slots: (slot) => ({
      root: slot({ attrs: (state) => ({ "data-status": state.value }) }),
    }),
  })
}
