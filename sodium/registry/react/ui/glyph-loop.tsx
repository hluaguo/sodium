"use client"
import { useEffect, useMemo, useRef, type CSSProperties } from "react"
import { observeMotion } from "@/lib/sodium-ambient-motion"
import { glyphStrip, glyphRate, type GlyphLoopProps } from "@/lib/sodium-glyph-loop"
import "./glyph-loop.css"

export { glyphLoopSvg, type GlyphLoopProps, type GlyphSequence } from "@/lib/sodium-glyph-loop"
export type { Glyph, GlyphShape } from "@/lib/sodium-glyph-matrix"

export function GlyphLoop(props: GlyphLoopProps) {
  const root = useRef<HTMLSpanElement>(null)
  useEffect(() => (root.current ? observeMotion(root.current) : undefined), [])
  const strip = useMemo(
    () => glyphStrip(props.frames, props.shape, props.frame),
    [props.frames, props.shape, props.frame],
  )
  return (
    <span
      ref={root}
      data-slot="glyph-loop"
      data-offscreen=""
      data-animated={strip.count > 1 ? "" : undefined}
      data-paused={props.paused ? "" : undefined}
      role={props.label ? "img" : undefined}
      aria-hidden={props.label ? undefined : "true"}
      aria-label={props.label}
      style={
        {
          "--sd-glyph-count": strip.count,
          "--sd-glyph-cycle": strip.count / glyphRate(props.fps) + "s",
        } as CSSProperties
      }
    >
      <svg viewBox={strip.viewBox} fill="currentColor" aria-hidden="true">
        <path d={strip.path} />
      </svg>
    </span>
  )
}
