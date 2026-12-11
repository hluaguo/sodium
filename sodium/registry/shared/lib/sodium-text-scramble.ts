import { definePrimitive } from "@ui-sdk/core"

const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"

export function scrambleCharacters(text: string) {
  return Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text), ({ segment }, index) => ({
    text: segment,
    frames: /^\s+$/.test(segment)
      ? [segment, segment, segment, segment, segment]
      : [
          ...Array.from(
            { length: 4 },
            (_, frame) =>
              alphabet[
                (alphabet.indexOf(segment.toUpperCase()) + (4 - frame) * 3 + (index % 3) + alphabet.length) %
                  alphabet.length
              ]!,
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
