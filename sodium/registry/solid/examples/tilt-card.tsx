import { TiltCard } from "@/components/ui/tilt-card"

export function Example() {
  return (
    <TiltCard
      defaultAngle={{ x: 6, y: -8 }}
      artwork={() => (
        <svg viewBox="0 0 160 160" fill="none">
          <path
            d="M32 48 80 20l48 28v64l-48 28-48-28Z M32 48l48 28 48-28M80 76v64"
            stroke="currentColor"
            stroke-width="1.5"
          />
          <path d="M80 76l48-28v64l-48 28Z" fill="currentColor" fill-opacity=".32" />
          <circle cx="80" cy="76" r="8" fill="currentColor" />
        </svg>
      )}
    />
  )
}
