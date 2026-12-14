"use client"
import { GlyphEditor, type GlyphShape } from "@/components/ui/glyph-editor"

const star = ["...#...", "...#...", "..###..", "#######", "..###..", "...#...", "...#..."]

export function Example(props: { shape?: GlyphShape; mirrored?: boolean; disabled?: boolean } = {}) {
  return (
    <GlyphEditor
      label="Draw a glyph"
      defaultValue={star}
      shape={props.shape}
      symmetry={props.mirrored ? "both" : "none"}
      disabled={props.disabled}
    />
  )
}
