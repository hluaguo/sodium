import { definePrimitive } from "@ui-sdk/core"

/** Stable keys match repeated graphemes in occurrence order, independent of position. */
export function morphCharacters(text: string) {
  const counts = new Map<string, number>()
  return Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text), ({ segment }) => {
    const occurrence = counts.get(segment) ?? 0
    counts.set(segment, occurrence + 1)
    return { key: JSON.stringify([segment, occurrence]), text: segment }
  })
}

/** Keep removed characters on their old track just long enough to fade away. */
export function prepareMorphExit(stage: HTMLElement | undefined | null, next: string) {
  if (!stage) return
  const overlay = stage.parentElement?.querySelector<HTMLElement>("[data-sd-morph-exits]")
  overlay?.replaceChildren()
  const reduced = stage.ownerDocument.defaultView?.matchMedia("(prefers-reduced-motion: reduce)").matches
  if (overlay && !reduced) {
    const keys = new Set(morphCharacters(next).map((char) => char.key))
    const bounds = overlay.getBoundingClientRect()
    for (const char of stage.querySelectorAll<HTMLElement>("[data-sd-morph-char]")) {
      if (keys.has(char.dataset.sdMorphChar ?? "")) continue
      const rect = char.getBoundingClientRect()
      const ghost = stage.ownerDocument.createElement("span")
      ghost.dataset.sdMorphExit = ""
      ghost.textContent = char.textContent
      ghost.style.left = `${rect.left - bounds.left}px`
      ghost.style.top = `${rect.top - bounds.top}px`
      overlay.append(ghost)
      ghost.addEventListener("animationend", () => ghost.remove(), { once: true })
    }
  }
}

export const textMorphPrimitive = definePrimitive({
  name: "text-morph",
  options: { value: "string" },
  controlled: ["value"],
  state: (options: { value?: string }) => ({ value: options.value ?? "" }),
  sync: (options) => ({ value: options.value ?? "" }),
  api: () => ({}),
  agent: { actions: [] },
  slots: (slot) => ({ root: slot({}) }),
})
