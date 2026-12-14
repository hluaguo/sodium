import { attrs, applyAttrs, bind } from "@ui-sdk/core/renderer"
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

export function attachDrawing(grid: HTMLElement) {
  const control = glyphEditorPrimitive({ id: "drawing", defaultValue: drawCross(), symmetry: "both" })
  const root = control.part("root")
  const cells = Array.from(grid.querySelectorAll<HTMLElement>("[data-sd-pixel]"))
  const render = () => {
    applyAttrs(grid, attrs(root))
    const { draft, value, cursor } = control.get()
    const rows = draft ?? value
    cells.forEach((cell, i) => {
      cell.tabIndex = i === cursor ? 0 : -1
      cell.setAttribute("aria-selected", String(rows[Math.floor(i / 3)][i % 3] === "#"))
    })
  }
  render()
  const unsubscribe = control.subscribe(render)
  const unbind = bind(root, grid)
  return () => {
    unsubscribe()
    unbind()
    control.destroy()
  }
}
