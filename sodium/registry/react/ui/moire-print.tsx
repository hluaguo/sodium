"use client"
import type { CSSProperties } from "react"
import "./moire-print.css"

export type MoirePrintProps = {
  separated?: boolean
  label?: string
  style?: CSSProperties & { [key: `--${string}`]: string | number | undefined }
}

/** Superimpose two engraved plates. The second plate moves when separation changes. */
export function MoirePrint(props: MoirePrintProps) {
  return (
    <div
      data-slot="moire-print"
      data-separated={(props.separated ?? true) ? "" : undefined}
      role="img"
      aria-label={props.label ?? "Two overlapping concentric prints"}
      style={props.style}
    >
      <span data-sd-moire-plate="" aria-hidden="true" />
      <span data-sd-moire-plate="" data-sd-moire-overlay="" aria-hidden="true" />
    </div>
  )
}
