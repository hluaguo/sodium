import { SpatialGallery, type SpatialGalleryItem } from "@/components/ui/spatial-gallery"

const items: SpatialGalleryItem[] = [
  {
    id: "cantilever",
    title: "Cantilever Plane",
    category: "Structure",
    description: "Suspended orthographic planes arranged along a single vanishing axis.",
    meta: [
      { label: "Ratio", value: "16:10" },
      { label: "Grid", value: "4px" },
      { label: "Year", value: "2026" },
    ],
    preview: () => (
      <svg viewBox="0 0 320 200" fill="none" aria-hidden="true">
        <rect
          x="28"
          y="32"
          width="176"
          height="96"
          rx="12"
          fill="currentColor"
          fill-opacity="0.06"
          stroke="currentColor"
          stroke-width="1.5"
        />
        <rect
          x="72"
          y="56"
          width="176"
          height="96"
          rx="12"
          fill="currentColor"
          fill-opacity="0.1"
          stroke="currentColor"
          stroke-width="1.5"
        />
        <rect x="116" y="80" width="176" height="88" rx="12" fill="currentColor" fill-opacity="0.9" />
        <line
          x1="140"
          y1="112"
          x2="220"
          y2="112"
          stroke="var(--sd-surface)"
          stroke-width="1.5"
          stroke-linecap="round"
        />
        <line
          x1="140"
          y1="128"
          x2="188"
          y2="128"
          stroke="var(--sd-surface)"
          stroke-opacity="0.55"
          stroke-width="1.5"
          stroke-linecap="round"
        />
      </svg>
    ),
  },
  {
    id: "acoustic-grid",
    title: "Acoustic Baffle",
    category: "Surface",
    description: "Repeating vertical ribs tuned for calm monochrome rhythm and contrast.",
    meta: [
      { label: "Pitch", value: "12mm" },
      { label: "Density", value: "68%" },
      { label: "Year", value: "2026" },
    ],
    preview: () => (
      <svg viewBox="0 0 320 200" fill="none" aria-hidden="true">
        <rect
          x="36"
          y="28"
          width="248"
          height="144"
          rx="14"
          stroke="currentColor"
          stroke-opacity="0.24"
          stroke-width="1.5"
        />
        <rect x="56" y="48" width="12" height="104" rx="4" fill="currentColor" fill-opacity="0.18" />
        <rect x="80" y="48" width="12" height="104" rx="4" fill="currentColor" fill-opacity="0.32" />
        <rect x="104" y="48" width="12" height="104" rx="4" fill="currentColor" fill-opacity="0.52" />
        <rect x="128" y="48" width="12" height="104" rx="4" fill="currentColor" fill-opacity="0.76" />
        <rect x="152" y="48" width="16" height="104" rx="4" fill="currentColor" />
        <rect x="180" y="48" width="12" height="104" rx="4" fill="currentColor" fill-opacity="0.76" />
        <rect x="204" y="48" width="12" height="104" rx="4" fill="currentColor" fill-opacity="0.52" />
        <rect x="228" y="48" width="12" height="104" rx="4" fill="currentColor" fill-opacity="0.32" />
        <rect x="252" y="48" width="12" height="104" rx="4" fill="currentColor" fill-opacity="0.18" />
      </svg>
    ),
  },
  {
    id: "radial-aperture",
    title: "Concentric Aperture",
    category: "Optics",
    description: "Nested circular rings stepped evenly from an 8px core to a 24px rim.",
    meta: [
      { label: "Rings", value: "5" },
      { label: "Stroke", value: "1.5px" },
      { label: "Year", value: "2026" },
    ],
    preview: () => (
      <svg viewBox="0 0 320 200" fill="none" aria-hidden="true">
        <circle cx="160" cy="100" r="72" stroke="currentColor" stroke-opacity="0.18" stroke-width="1.5" />
        <circle cx="160" cy="100" r="56" stroke="currentColor" stroke-opacity="0.32" stroke-width="1.5" />
        <circle cx="160" cy="100" r="40" stroke="currentColor" stroke-opacity="0.54" stroke-width="1.5" />
        <circle cx="160" cy="100" r="24" stroke="currentColor" stroke-width="1.5" />
        <circle cx="160" cy="100" r="10" fill="currentColor" />
        <line
          x1="64"
          y1="100"
          x2="256"
          y2="100"
          stroke="currentColor"
          stroke-opacity="0.2"
          stroke-width="1.5"
          stroke-dasharray="3 4"
        />
        <line
          x1="160"
          y1="20"
          x2="160"
          y2="180"
          stroke="currentColor"
          stroke-opacity="0.2"
          stroke-width="1.5"
          stroke-dasharray="3 4"
        />
      </svg>
    ),
  },
  {
    id: "monolith-elevation",
    title: "Stepped Elevation",
    category: "Volume",
    description: "Stacked neutral tiers establishing spatial hierarchy through lightness alone.",
    meta: [
      { label: "Tiers", value: "4" },
      { label: "Scale", value: "1:50" },
      { label: "Year", value: "2026" },
    ],
    preview: () => (
      <svg viewBox="0 0 320 200" fill="none" aria-hidden="true">
        <rect
          x="44"
          y="140"
          width="232"
          height="28"
          rx="6"
          fill="currentColor"
          fill-opacity="0.12"
          stroke="currentColor"
          stroke-opacity="0.28"
          stroke-width="1.5"
        />
        <rect
          x="68"
          y="106"
          width="184"
          height="28"
          rx="6"
          fill="currentColor"
          fill-opacity="0.26"
          stroke="currentColor"
          stroke-opacity="0.42"
          stroke-width="1.5"
        />
        <rect
          x="92"
          y="72"
          width="136"
          height="28"
          rx="6"
          fill="currentColor"
          fill-opacity="0.52"
          stroke="currentColor"
          stroke-opacity="0.65"
          stroke-width="1.5"
        />
        <rect x="116" y="38" width="88" height="28" rx="6" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: "modular-index",
    title: "Modular Field",
    category: "Grid",
    description: "Asymmetric column divisions anchored to a strict 4px baseline cadence.",
    meta: [
      { label: "Columns", value: "12" },
      { label: "Module", value: "16px" },
      { label: "Year", value: "2026" },
    ],
    preview: () => (
      <svg viewBox="0 0 320 200" fill="none" aria-hidden="true">
        <rect
          x="36"
          y="32"
          width="112"
          height="136"
          rx="10"
          fill="currentColor"
          fill-opacity="0.08"
          stroke="currentColor"
          stroke-width="1.5"
        />
        <rect x="164" y="32" width="120" height="60" rx="10" fill="currentColor" />
        <rect
          x="164"
          y="108"
          width="52"
          height="60"
          rx="10"
          fill="currentColor"
          fill-opacity="0.22"
          stroke="currentColor"
          stroke-width="1.5"
        />
        <rect
          x="232"
          y="108"
          width="52"
          height="60"
          rx="10"
          fill="currentColor"
          fill-opacity="0.08"
          stroke="currentColor"
          stroke-width="1.5"
        />
        <line x1="56" y1="60" x2="124" y2="60" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
        <line
          x1="56"
          y1="76"
          x2="108"
          y2="76"
          stroke="currentColor"
          stroke-opacity="0.45"
          stroke-width="1.5"
          stroke-linecap="round"
        />
      </svg>
    ),
  },
]

export function Example() {
  return (
    <div style={{ width: "min(100%, 44rem)", "min-width": "0" }}>
      <SpatialGallery
        label="Architectural studies"
        items={items}
        defaultValue="acoustic-grid"
        defaultSelected={["acoustic-grid"]}
      />
    </div>
  )
}
