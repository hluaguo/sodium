"use client"
import { Orbit } from "@/components/ui/orbit"

const items = [
  ["Database", "M4 6c0-4 16-4 16 0v12c0 4-16 4-16 0ZM4 6c0 4 16 4 16 0M4 12c0 4 16 4 16 0"],
  ["Mail", "M3 5h18v14H3zM3 6l9 7 9-7"],
  ["Calendar", "M4 5h16v16H4zM4 10h16M8 3v4M16 3v4"],
  ["Chat", "M4 4h16v13H9l-5 4z"],
  ["Chart", "M4 4v16h16M8 16l4-6 4 3 4-7"],
  ["Code", "m9 6-6 6 6 6m6-12 6 6-6 6"],
  ["Cloud", "M6 18a4 4 0 0 1 0-8 6 6 0 0 1 12-1 4.5 4.5 0 0 1 0 9Z"],
  ["Lock", "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3"],
  ["File", "M5 3h10l4 4v14H5zM14 3v5h5M8 13h8M8 17h8"],
  ["Search", "M16 16l5 5M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0"],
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
    <div
      style={{
        width: "min(22rem, calc(100vw - 5rem))",
        maxWidth: "100%",
        overflow: "clip",
        overflowClipMargin: "24px",
      }}
    >
      <Orbit
        label="Stack integrations"
        center={() => (
          <span style={{ display: "grid", gap: "4px", justifyItems: "center" }}>
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              width="16"
              height="16"
              stroke="currentColor"
              fill="none"
              strokeWidth="1.5"
            >
              <path d="M12 3l9 5v8l-9 5-9-5V8zM3 8l9 5 9-5M12 13v8" />
            </svg>
            <span>Connects with your stack</span>
          </span>
        )}
        rings={[{ items: items.slice(0, 4), direction: "reverse" }, { items: items.slice(4) }]}
      />
    </div>
  )
}
