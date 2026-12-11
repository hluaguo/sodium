import { definePrimitive } from "@ui-sdk/core"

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
