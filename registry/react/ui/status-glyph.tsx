"use client"
import "./status-glyph.css"

export type GlyphStatus = "pending" | "running" | "waiting" | "complete" | "error" | "skipped"
export type StatusGlyphProps = { status: GlyphStatus }

/**
 * A 16px status mark whose shapes morph in place: a dashed ring waits, an arc
 * spins, a check draws itself. Decorative; name the status next to it.
 */
export function StatusGlyph(props: StatusGlyphProps) {
  return (
    <svg data-slot="status-glyph" data-status={props.status} viewBox="0 0 16 16" aria-hidden="true">
      <circle data-sd-glyph-track="" cx="8" cy="8" r="6.25" />
      <circle data-sd-glyph-arc="" cx="8" cy="8" r="6.25" pathLength="100" />
      <circle data-sd-glyph-disc="" cx="8" cy="8" r="7" />
      <circle data-sd-glyph-dot="" cx="8" cy="8" r="2" />
      <path data-sd-glyph-check="" d="m5.25 8.25 1.9 1.9 3.6-4.1" pathLength="1" />
      <path data-sd-glyph-cross="" d="M6 6l4 4M10 6l-4 4" />
      <path data-sd-glyph-slash="" d="M5 11 11 5" />
    </svg>
  )
}
