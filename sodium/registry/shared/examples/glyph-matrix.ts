import { blankGlyph, glyphLine, glyphSvg, transformGlyph } from "@/lib/sodium-glyph-matrix"

const stroke = glyphLine(blankGlyph(7), 3, 21, true, "both")
export const diamond = glyphSvg(stroke)
export const inverted = glyphSvg(transformGlyph(stroke, "invert"), "square")
