import { definePrimitive } from "@ui-sdk/core"
import { afterCommit } from "./sodium-flip"

export function morphCharacters(text: string) {
  const counts = new Map<string, number>()
  return Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text), ({ segment }) => {
    const occurrence = counts.get(segment) ?? 0
    counts.set(segment, occurrence + 1)
    return { key: JSON.stringify([segment, occurrence]), text: segment }
  })
}

export function prepareMorphExit(stage: HTMLElement | undefined | null, next: string) {
  if (!stage) return
  const overlay = stage.parentElement?.querySelector<HTMLElement>("[data-sd-morph-exits]")
  overlay?.replaceChildren()
  const reduced = stage.ownerDocument.defaultView?.matchMedia("(prefers-reduced-motion: reduce)").matches
  if (overlay && !reduced) {
    const keys = new Set(morphCharacters(next).map((char) => char.key))
    const bounds = overlay.getBoundingClientRect()
    const removed = [...stage.querySelectorAll<HTMLElement>("[data-sd-morph-char]")]
      .filter((char) => !keys.has(char.dataset.sdMorphChar ?? ""))
      .map((char) => ({ char, rect: char.getBoundingClientRect() }))
    for (const { char, rect } of removed) {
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

const moving = new WeakMap<HTMLElement, Animation>()
const pending = new WeakMap<HTMLElement, () => void>()

export function animateMorph(stage: HTMLElement | null | undefined, mutate: () => void) {
  if (!stage) return mutate()
  pending.get(stage)?.()
  const elements = () => [...stage.querySelectorAll<HTMLElement>("[data-sd-morph-char]")]
  const before = new Map(elements().map((el) => [el.dataset.sdMorphChar, el.getBoundingClientRect()]))
  const reduced = stage.ownerDocument.defaultView!.matchMedia("(prefers-reduced-motion: reduce)")
  if (reduced.matches) {
    for (const el of elements()) moving.get(el)?.cancel()
    return mutate()
  }
  let stop = () => {}
  const cleanup = () => {
    stop()
    pending.delete(stage)
  }
  const play = () => {
    cleanup()
    const chars = elements()
    for (const el of chars) moving.get(el)?.cancel()
    if (reduced.matches) return
    const measurements = chars.flatMap((el) => {
      const first = before.get(el.dataset.sdMorphChar)
      return first ? [{ el, first, last: el.getBoundingClientRect() }] : []
    })
    const style = getComputedStyle(stage)
    const token = style.getPropertyValue("--sd-duration-slow").trim()
    const duration = parseFloat(token) * (token.endsWith("ms") ? 1 : 1000) || 300
    const easing = style.getPropertyValue("--sd-ease").trim() || "ease-out"
    for (const { el, first, last } of measurements) {
      const x = first.left - last.left,
        y = first.top - last.top
      if (Math.abs(x) < 0.5 && Math.abs(y) < 0.5) continue
      const crossings = measurements.flatMap((other) => {
        if (
          other.el === el ||
          Math.abs(first.top - other.first.top) >= first.height / 2 ||
          Math.abs(last.top - other.last.top) >= last.height / 2
        )
          return []
        const start = first.left + first.width / 2 - other.first.left - other.first.width / 2
        const end = last.left + last.width / 2 - other.last.left - other.last.width / 2
        if (start * end >= 0) return []
        return [{ start, end, reach: (last.width + other.last.width) * 0.7 }]
      })
      const keyframes: Keyframe[] = crossings.length
        ? Array.from({ length: 33 }, (_, i) => {
            const t = i / 32
            const near =
              i === 0 || i === 32
                ? 0
                : Math.max(
                    ...crossings.map(({ start, end, reach }) =>
                      Math.max(0, 1 - Math.abs(start + (end - start) * t) / Math.max(1, reach)),
                    ),
                  )
            const lift = Math.sign(x) * 8 * near
            return {
              offset: t,
              transform: `translate3d(${x * (1 - t)}px, ${y * (1 - t) + lift}px, 0)`,
              opacity: 1 - near * 0.82,
            }
          })
        : [{ transform: `translate3d(${x}px, ${y}px, 0)` }, { transform: "none" }]
      const animation = el.animate(keyframes, { duration, easing })
      moving.set(el, animation)
      const stop = () => {
        if (reduced.matches) animation.cancel()
      }
      reduced.addEventListener("change", stop)
      const clear = () => {
        reduced.removeEventListener("change", stop)
        if (moving.get(el) === animation) moving.delete(el)
      }
      void animation.finished.then(clear, clear)
    }
  }
  stop = afterCommit(stage, { childList: true, subtree: true }, play)
  pending.set(stage, cleanup)
  mutate()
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
