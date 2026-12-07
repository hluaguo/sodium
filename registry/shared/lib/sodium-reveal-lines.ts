import { definePrimitive } from "@ui-sdk/core"

export type RevealMode = "lines" | "words"
export type RevealCadence = "tight" | "measured"

export function revealUnits(text: string, mode: RevealMode) {
  let index = 0
  return text.split("\n").map(line => ({
    units: (mode === "lines" ? [line] : line.split(/\s+/).filter(Boolean))
      .map(text => ({ text, index: index++ })),
  }))
}

export const revealLinesPrimitive = definePrimitive({
  name: "reveal-lines",
  options: { value: "string" },
  controlled: ["value"],
  state: (options: { value?: string }) => ({ value: options.value ?? "" }),
  sync: options => ({ value: options.value ?? "" }),
  api: () => ({}),
  agent: { actions: [] },
  slots: slot => ({ root: slot({}) }),
})
