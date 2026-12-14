import { GlyphLoop, type GlyphShape } from "@/components/ui/glyph-loop"

const wave = Array.from({ length: 12 }, (_, t) =>
  Array.from({ length: 9 }, (_, y) =>
    Array.from({ length: 9 }, (_, x) => {
      const offset = Math.round(2.5 * Math.sin(Math.PI * (x / 5 - t / 6)))
      return Math.abs(y - 4 - offset) <= 1 ? "#" : "."
    }).join(""),
  ),
)

export function Example(props: { shape?: GlyphShape; fps?: number; paused?: boolean } = {}) {
  return (
    <div style={{ "--sd-glyph-loop-size": "5rem" } as React.CSSProperties}>
      <GlyphLoop frames={wave} label="Wave" shape={props.shape} fps={props.fps} paused={props.paused} />
    </div>
  )
}
