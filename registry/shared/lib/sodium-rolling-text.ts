import { definePrimitive } from "@ui-sdk/core"

/** Keep combining marks and emoji together in each moving window. */
export function rollingCharacters(text: string) {
  return Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text), ({ segment }) => segment)
}

export const rollingTextPrimitive = definePrimitive({
  name: "rolling-text",
  options: { value: "string" },
  controlled: ["value"],
  state: (options: { value?: string }) => ({ value: options.value ?? "" }),
  sync: (options) => ({ value: options.value ?? "" }),
  api: () => ({}),
  agent: { actions: [] },
  slots: (slot) => ({ root: slot({}) }),
})
