import type { CSSProperties } from "react"
import { TiltCard } from "@/components/ui/tilt-card"

export function Example() {
  return (
    <div
      style={
        { width: "min(100%, 36rem)", "--sd-tilt-card-depth": 1.5, "--sd-tilt-card-max-angle": 22 } as CSSProperties
      }
    >
      <TiltCard
        defaultAngle={{ x: 6, y: -8 }}
        artwork={() => (
          <svg viewBox="0 0 160 160" fill="none">
            <path
              d="M32 48 80 20l48 28v64l-48 28-48-28Z M32 48l48 28 48-28M80 76v64"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <path d="M80 76l48-28v64l-48 28Z" fill="currentColor" fillOpacity=".32" />
            <circle cx="80" cy="76" r="8" fill="currentColor" />
          </svg>
        )}
      />
    </div>
  )
}
