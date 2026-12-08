"use client"
import { FloatingDock, type FloatingDockItem } from "@/components/ui/floating-dock"

const icons = [
  ["Overview", "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"],
  ["Files", "M3 6h7l2 3h9v11H3z"],
  ["Notes", "M5 3h14v18H5zM8 8h8M8 12h8M8 16h5"],
  ["Search", "M20 20l-5-5M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0"],
  ["Settings", "M4 6h16M4 12h16M4 18h16M8 3v6M16 9v6M10 15v6"],
]
export function Example() {
  const items: FloatingDockItem[] = icons.map(([label, path]) => ({
    id: label.toLowerCase(),
    label,
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={path} />
      </svg>
    ),
  }))
  return <FloatingDock items={items} defaultValue="overview" />
}
