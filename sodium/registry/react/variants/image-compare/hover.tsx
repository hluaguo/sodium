import type { CSSProperties } from "react"
import { ImageCompare } from "@/components/ui/image-compare"

function Mockup(props: { revised?: boolean }) {
  return (
    <svg viewBox="0 0 360 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="360" height="220" fill="var(--sd-muted)" />
      <rect x="56" y="32" width="248" height="156" rx="12" fill="var(--sd-surface)" stroke="var(--sd-border)" />
      <rect x="72" y="48" width="48" height="8" rx="4" fill="var(--sd-fg)" />
      <path d="M56 68h248" stroke="var(--sd-border)" />
      <rect x="72" y="84" width={props.revised ? "160" : "104"} height="12" rx="4" fill="var(--sd-fg)" />
      <rect x="72" y="108" width="120" height="4" rx="2" fill="var(--sd-muted-fg)" opacity=".5" />
      <rect x="72" y="120" width="96" height="4" rx="2" fill="var(--sd-muted-fg)" opacity=".5" />
      <rect x="72" y="144" width="72" height="20" rx="4" fill="var(--sd-fg)" />
      <rect
        x={props.revised ? "232" : "208"}
        y="136"
        width={props.revised ? "56" : "80"}
        height="28"
        rx="4"
        fill="var(--sd-input)"
      />
    </svg>
  )
}

export function Example() {
  return (
    <ImageCompare
      style={
        {
          "--sd-image-compare-line-width": "1px",
          "--sd-image-compare-handle-scale": "1.05",
          "--sd-image-compare-glow-strength": "0.18",
          "--sd-image-compare-caption-dim": "0.8",
        } as CSSProperties
      }
      title="Layout review"
      mode="hover"
      before={() => <Mockup />}
      after={() => <Mockup revised />}
      beforeLabel="Draft"
      afterLabel="Revision"
      label="Layout comparison position"
      presets={false}
    />
  )
}
