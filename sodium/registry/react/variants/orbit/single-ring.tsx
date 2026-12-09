"use client"
import type { CSSProperties } from "react"
import { Orbit } from "@/components/ui/orbit"

const items = [
  ["Database", "M4 6c0-4 16-4 16 0v12c0 4-16 4-16 0ZM4 6c0 4 16 4 16 0M4 12c0 4 16 4 16 0"],
  ["Mail", "M3 5h18v14H3zM3 6l9 7 9-7"],
  ["Calendar", "M4 5h16v16H4zM4 10h16M8 3v4M16 3v4"],
  ["Chat", "M4 4h16v13H9l-5 4z"],
].map(([label, path]) => ({
  id: label!.toLowerCase(),
  label: label!,
  icon: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d={path} />
    </svg>
  ),
}))

export function Example() {
  return (
    <div style={{ width: "min(18rem, calc(100vw - 5rem))", maxWidth: "100%" }}>
      <Orbit
        style={
          {
            "--sd-orbit-speed": "1.4",
            "--sd-orbit-track-contrast": "15%",
            "--sd-orbit-lift": "1.05",
            "--sd-orbit-dim": "0.8",
          } as CSSProperties
        }
        label="Compact integrations"
        center={() => <span>Tools</span>}
        rings={[{ items }]}
        showControls={false}
      />
    </div>
  )
}
