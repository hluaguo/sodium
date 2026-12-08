import { definePrimitive } from "@ui-sdk/core"

const alphabet = "[]<>/\\+-=:#*"

/** Four deterministic intermediate glyphs, followed by the actual character. */
export function scrambleCharacters(text: string) {
  return Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text), ({ segment }, index) => ({
    text: segment,
    frames: /^\s+$/.test(segment)
      ? [segment, segment, segment, segment, segment]
      : [
          ...Array.from(
            { length: 4 },
            (_, frame) => alphabet[(segment.codePointAt(0)! + index * 7 + frame * 5) % alphabet.length]!,
          ),
          segment,
        ],
  }))
}

export const textScramblePrimitive = definePrimitive({
  name: "text-scramble",
  options: { value: "string" },
  controlled: ["value"],
  state: (options: { value?: string }) => ({ value: options.value ?? "" }),
  sync: (options) => ({ value: options.value ?? "" }),
  api: () => ({}),
  agent: { actions: [] },
  slots: (slot) => ({ root: slot({}) }),
})
