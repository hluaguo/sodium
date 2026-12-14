import { createChange, definePrimitive } from "@ui-sdk/core"
import { blankGlyph, glyphLine, isGlyph, type Glyph, type GlyphShape, type GlyphSymmetry } from "./sodium-glyph-matrix"

export type GlyphEditorProps = {
  label?: string
  value?: Glyph
  defaultValue?: Glyph
  onValueChange?: (rows: Glyph) => void
  symmetry?: GlyphSymmetry
  shape?: GlyphShape
  underlay?: Glyph
  disabled?: boolean
}

type Options = Omit<GlyphEditorProps, "label" | "shape" | "underlay">
type State = { symmetry?: GlyphSymmetry; value: Glyph; draft: Glyph | null; cursor: number; disabled: boolean }

function checked(rows: Glyph) {
  if (!isGlyph(rows)) throw new TypeError("Use a 3 to 16 cell square made of # and .")
  return rows
}

function destination(key: string, index: number, n: number, whole: boolean) {
  const x = index % n
  switch (key) {
    case "ArrowLeft":
      return x ? index - 1 : index
    case "ArrowRight":
      return x < n - 1 ? index + 1 : index
    case "ArrowUp":
      return index >= n ? index - n : index
    case "ArrowDown":
      return index < n * (n - 1) ? index + n : index
    case "Home":
      return whole ? 0 : index - x
    case "End":
      return whole ? n * n - 1 : index - x + n - 1
  }
}

export const glyphEditorPrimitive = definePrimitive({
  name: "glyph-editor",
  options: { value: "value", defaultValue: "value", onValueChange: "callback", symmetry: "value", disabled: "boolean" },
  controlled: ["value"],
  state: (options: Options): State => ({
    value: checked(options.value ?? options.defaultValue ?? blankGlyph()),
    draft: null,
    cursor: 0,
    symmetry: options.symmetry,
    disabled: !!options.disabled,
  }),
  sync: (options) => ({
    ...(options.value === undefined ? {} : { value: checked(options.value) }),
    ...(options.disabled ? { draft: null } : {}),
    symmetry: options.symmetry,
    disabled: !!options.disabled,
  }),
  api: (context) => {
    const change = createChange(context)
    const setValue = (rows: Glyph) => {
      const { value, disabled } = context.store.get()
      if (disabled) return
      if (checked(rows).length !== value.length) throw new RangeError("Keep the same grid size.")
      if (rows.join("") !== value.join("")) change("value", rows, { reason: "paint" })
    }
    return {
      setValue,
      setCell(row: number, column: number, filled: boolean) {
        const { value } = context.store.get()
        const n = value.length
        if (![row, column].every((k) => Number.isInteger(k) && k >= 1 && k <= n) || typeof filled !== "boolean") {
          throw new RangeError(`Use row and column numbers from 1 to ${n} and a boolean filled value.`)
        }
        const index = (row - 1) * n + column - 1
        setValue(glyphLine(value, index, index, filled, context.store.get().symmetry))
      },
      clear: () => setValue(blankGlyph(context.store.get().value.length)),
    }
  },
  agent: { actions: ["setValue", "setCell", "clear"] },
  slots: (slot) => ({
    root: slot<{}, { value: Glyph; cursor: number; disabled: boolean }>({
      role: "grid",
      keys: { none: "Roving cells handle navigation and painting in the bound grid." },
      attrs: (state) => ({
        "aria-disabled": String(state.disabled),
        "aria-multiselectable": "true",
        "data-disabled": state.disabled ? "" : undefined,
        "data-drawing": state.draft ? "" : undefined,
      }),
      state: ({ value, draft, cursor, disabled }) => ({
        value: draft?.length === value.length ? draft : value,
        cursor: Math.min(cursor, value.length ** 2 - 1),
        disabled,
      }),
      bind: (el, { api, store }) => {
        type Stroke = {
          id: number
          last: number
          filled: boolean
          before: Glyph
          current: Glyph
          mirror?: GlyphSymmetry
        }
        let stroke: Stroke | undefined
        const coordinates = (event: PointerEvent, n: number) => {
          const rect = el.getBoundingClientRect()
          const at = (position: number) => Math.max(0, Math.min(n - 1, Math.floor(position * n)))
          return at((event.clientY - rect.top) / rect.height) * n + at((event.clientX - rect.left) / rect.width)
        }
        const focus = (index: number) => {
          store.set({ cursor: index })
          el.querySelector<HTMLElement>(`[data-sd-pixel="${index}"]`)?.focus({ preventScroll: true })
        }
        const cancel = () => {
          const pointer = stroke?.id
          stroke = undefined
          store.set({ draft: null })
          if (pointer !== undefined && el.hasPointerCapture(pointer)) el.releasePointerCapture(pointer)
        }
        const paint = (event: PointerEvent) => {
          if (!stroke || stroke.id !== event.pointerId) return
          const { value, disabled } = store.get()
          if (disabled || value !== stroke.before) return cancel()
          const index = coordinates(event, value.length)
          stroke.current = glyphLine(stroke.current, stroke.last, index, stroke.filled, stroke.mirror)
          stroke.last = index
          store.set({ draft: stroke.current })
        }
        const start = (event: PointerEvent) => {
          const { value, disabled } = store.get()
          if (disabled || stroke || event.button !== 0 || !event.isPrimary) return
          event.preventDefault()
          const n = value.length
          const index = coordinates(event, n)
          const filled = value[Math.floor(index / n)][index % n] !== "#"
          stroke = {
            id: event.pointerId,
            last: index,
            filled,
            before: value,
            current: value,
            mirror: store.get().symmetry,
          }
          el.setPointerCapture(event.pointerId)
          focus(index)
          paint(event)
        }
        const end = (event: PointerEvent) => {
          if (!stroke || event.pointerId !== stroke.id) return
          if (event.type === "pointerup") {
            paint(event)
            if (stroke) api.setValue(stroke.current)
          }
          cancel()
        }
        const toggle = (index: number) => {
          const { value } = store.get()
          const y = Math.floor(index / value.length)
          const x = index % value.length
          api.setCell(y + 1, x + 1, value[y][x] !== "#")
        }
        const key = (event: KeyboardEvent) => {
          if (event.defaultPrevented || store.get().disabled || event.isComposing || event.altKey) return
          if (stroke) {
            if (event.key === "Escape") {
              event.preventDefault()
              cancel()
            }
            return
          }
          const index = Number((event.target as HTMLElement).dataset.sdPixel)
          if (!Number.isInteger(index)) return
          const n = store.get().value.length
          const target = destination(event.key, index, n, event.ctrlKey || event.metaKey)
          if (target !== undefined) {
            event.preventDefault()
            focus(target)
          } else if (event.key === " " || event.key === "Enter") {
            event.preventDefault()
            if (!event.repeat) toggle(index)
          }
        }
        const click = (event: MouseEvent) => {
          if (event.detail !== 0 || store.get().disabled || stroke) return
          const index = Number((event.target as HTMLElement).dataset.sdPixel)
          if (!Number.isInteger(index)) return
          focus(index)
          toggle(index)
        }
        const events = new AbortController()
        const { signal } = events
        el.addEventListener("keydown", key, { signal })
        el.addEventListener("click", click, { signal })
        el.addEventListener("pointerdown", start, { signal })
        el.addEventListener("pointermove", paint, { signal })
        for (const name of ["pointerup", "pointercancel", "lostpointercapture"] as const) {
          el.addEventListener(name, end, { signal })
        }
        return () => events.abort()
      },
    }),
  }),
})
