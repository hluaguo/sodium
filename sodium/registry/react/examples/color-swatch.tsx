"use client"
import { ColorSwatch } from "@/components/ui/color-swatch"

export function Example(props: { token?: boolean; contrast?: boolean; disabled?: boolean } = {}) {
  return (
    <div style={{ width: "min(100%, 13rem)" }}>
      <ColorSwatch
        label="Graphite"
        hex="#525252"
        description="Secondary text"
        value={props.token ? "var(--graphite)" : undefined}
        compareTo={props.contrast === false ? undefined : "#FFFFFF"}
        disabled={props.disabled}
      />
    </div>
  )
}
