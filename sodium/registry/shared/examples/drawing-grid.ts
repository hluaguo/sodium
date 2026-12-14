import { glyphEditorPrimitive } from "@/lib/sodium-glyph-editor"
import { blankGlyph } from "@/lib/sodium-glyph-matrix"

export function drawCross() {
  const control = glyphEditorPrimitive({ id: "cross", defaultValue: blankGlyph(3), symmetry: "both" })
  control.api.setCell(1, 1, true)
  control.api.setCell(2, 2, true)
  const rows = control.get().value
  control.destroy()
  return rows
}
