import { glyphPath, glyphSvg, isGlyph, type Glyph, type GlyphShape } from "./sodium-glyph-matrix"

export type GlyphSequence = {
  frames: readonly Glyph[]
  shape?: GlyphShape
  fps?: number
}

export type GlyphLoopProps = GlyphSequence & {
  label?: string
  paused?: boolean
  frame?: number
}

export function glyphRate(fps?: number) {
  return fps !== undefined && Number.isFinite(fps) ? Math.min(24, Math.max(1, Math.round(fps))) : 8
}

export function glyphStrip(frames: readonly Glyph[], shape?: GlyphShape, frame?: number) {
  if (!frames.length || frames.length > 32) throw new RangeError("Use 1 to 32 glyphs.")
  for (const rows of frames) {
    if (!isGlyph(rows) || rows.length !== frames[0].length) throw new TypeError("Use square glyphs of the same size.")
  }
  const side = frames[0].length * 10
  const cells = frame === undefined ? frames.flat() : (frames[Math.trunc(frame)] ?? frames[0])
  return {
    viewBox: `0 0 ${side} ${side}`,
    path: glyphPath(cells, shape),
    count: frame === undefined ? frames.length : 1,
  }
}

export function glyphLoopSvg({ frames, fps, shape }: GlyphSequence): string {
  const { path, viewBox, count } = glyphStrip(frames, shape)
  if (count === 1) return glyphSvg(frames[0], shape)
  const style = `@keyframes sd-glyph-step{to{transform:translateY(calc(-100% * var(--sd-glyph-count)))}}@media(prefers-reduced-motion:no-preference){.sd-glyph-strip{transform-box:view-box;animation:sd-glyph-step var(--sd-glyph-cycle) steps(var(--sd-glyph-count),end) infinite}}`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" overflow="hidden" fill="currentColor"><style>${style}</style><path class="sd-glyph-strip" style="--sd-glyph-count:${count};--sd-glyph-cycle:${count / glyphRate(fps)}s" d="${path}"/></svg>`
}
