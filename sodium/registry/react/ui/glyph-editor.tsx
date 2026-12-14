"use client"
import { createParts } from "@ui-sdk/react/primitive"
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
        <>
          {state.value.map((row, y) => (
            <div role="row" key={y}>
              {Array.from(row, (cell, x) => {
                const index = y * state.value.length + x
                return (
                  <span
                    key={x}
                    role="gridcell"
                    data-sd-pixel={index}
                    data-underlay={props.underlay?.[y]?.[x] === "#" ? "" : undefined}
                    aria-label={`Row ${y + 1}, column ${x + 1}`}
                    aria-selected={cell === "#"}
                    tabIndex={!state.disabled && index === state.cursor ? 0 : -1}
                  />
                )
              })}
            </div>
          ))}
        </>
      )}
    </Root>
  )
}
