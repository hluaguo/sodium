import { For } from "solid-js"
import { createParts } from "@ui-sdk/solid/primitive"
import { glyphEditorPrimitive, type DrawingGridOptions } from "@/lib/sodium-glyph-editor"
import type { Glyph, GlyphShape } from "@/lib/sodium-glyph-matrix"
import "./glyph-editor.css"

export type GlyphEditorProps = DrawingGridOptions & { label?: string; shape?: GlyphShape; underlay?: Glyph }
export type { Glyph, GlyphShape, GlyphSymmetry } from "@/lib/sodium-glyph-matrix"

const { Root } = createParts(glyphEditorPrimitive, { root: "div" })

export function GlyphEditor(props: GlyphEditorProps) {
  return (
    <Root
      aria-label={props.label ?? "Glyph"}
      value={props.value}
      defaultValue={props.defaultValue}
      onValueChange={props.onValueChange}
      disabled={props.disabled}
      symmetry={props.symmetry}
      data-shape={props.shape ?? "dot"}
    >
      {(state) => (
        <For each={state.value} keyed={false}>
          {(row, y) => (
            <div role="row">
              <For each={Array.from(row())} keyed={false}>
                {(cell, x) => {
                  const index = () => y * state.value.length + x
                  return (
                    <span
                      role="gridcell"
                      data-sd-pixel={index()}
                      data-underlay={props.underlay?.[y]?.[x] === "#" ? "" : undefined}
                      aria-label={`Row ${y + 1}, column ${x + 1}`}
                      aria-selected={cell() === "#" ? "true" : "false"}
                      tabindex={!state.disabled && index() === state.cursor ? 0 : -1}
                    />
                  )
                }}
              </For>
            </div>
          )}
        </For>
      )}
    </Root>
  )
}
