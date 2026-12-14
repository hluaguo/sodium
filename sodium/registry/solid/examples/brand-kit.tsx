import { BrandKit, type BrandColor, type BrandMark, type BrandTypeface } from "@/components/ui/brand-kit"

const marks: BrandMark[] = [
  {
    id: "lockup",
    name: "Primary Lockup",
    usage: "Headers & docs",
    spec: "Min 96px",
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 40" fill="none"><rect x="4" y="6" width="28" height="28" rx="6" stroke="currentColor" stroke-width="1.5"/><path d="M13 13v14M23 13l-7 7 7 7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><text x="44" y="26" fill="currentColor" font-family="Geist, sans-serif" font-size="16" font-weight="600" letter-spacing="0.12em">KESTREL</text></svg>`,
    preview: () => (
      <svg viewBox="0 0 180 40" width="180" height="40" fill="none" aria-hidden="true">
        <rect x="4" y="6" width="28" height="28" rx="6" stroke="currentColor" stroke-width="1.5" />
        <path
          d="M13 13v14M23 13l-7 7 7 7"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        <text
          x="44"
          y="26"
          fill="currentColor"
          font-family="Geist, sans-serif"
          font-size="16"
          font-weight="600"
          letter-spacing="0.12em"
        >
          KESTREL
        </text>
      </svg>
    ),
  },
  {
    id: "symbol",
    name: "Logomark",
    usage: "App icons & nav",
    spec: "Min 24px",
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none"><rect x="6" y="6" width="36" height="36" rx="8" stroke="currentColor" stroke-width="1.5"/><path d="M18 15v18M31 15l-9 9 9 9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    preview: () => (
      <svg viewBox="0 0 48 48" width="48" height="48" fill="none" aria-hidden="true">
        <rect x="6" y="6" width="36" height="36" rx="8" stroke="currentColor" stroke-width="1.5" />
        <path
          d="M18 15v18M31 15l-9 9 9 9"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    ),
  },
  {
    id: "wordmark",
    name: "Wordmark",
    usage: "Editorial & print",
    spec: "Min 72px",
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 36" fill="none"><text x="80" y="24" text-anchor="middle" fill="currentColor" font-family="Geist, sans-serif" font-size="18" font-weight="600" letter-spacing="0.18em">KESTREL</text></svg>`,
    preview: () => (
      <svg viewBox="0 0 160 36" width="160" height="36" fill="none" aria-hidden="true">
        <text
          x="80"
          y="24"
          text-anchor="middle"
          fill="currentColor"
          font-family="Geist, sans-serif"
          font-size="18"
          font-weight="600"
          letter-spacing="0.18em"
        >
          KESTREL
        </text>
      </svg>
    ),
  },
  {
    id: "monogram",
    name: "Monogram",
    usage: "Favicons & avatars",
    spec: "16×16 grid",
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none"><rect x="6" y="6" width="36" height="36" rx="8" fill="#181818"/><path d="M18 15v18M31 15l-9 9 9 9" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    preview: () => (
      <svg viewBox="0 0 48 48" width="48" height="48" fill="none" aria-hidden="true">
        <rect x="6" y="6" width="36" height="36" rx="8" fill="currentColor" />
        <path
          d="M18 15v18M31 15l-9 9 9 9"
          stroke="var(--_preview-bg, #ffffff)"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    ),
  },
]

const palette: BrandColor[] = [
  {
    id: "ink",
    name: "Ink",
    token: "--kestrel-ink",
    hex: "#181818",
    oklch: "oklch(0.209 0 0)",
    role: "Primary text & fills",
  },
  {
    id: "graphite",
    name: "Graphite",
    token: "--kestrel-graphite",
    hex: "#404040",
    oklch: "oklch(0.371 0 0)",
    role: "Strong emphasis",
  },
  { id: "ash", name: "Ash", token: "--kestrel-ash", hex: "#6A6A6A", oklch: "oklch(0.524 0 0)", role: "Secondary copy" },
  {
    id: "stone",
    name: "Stone",
    token: "--kestrel-stone",
    hex: "#D4D4D4",
    oklch: "oklch(0.869 0 0)",
    role: "Hairlines & inputs",
  },
  {
    id: "mist",
    name: "Mist",
    token: "--kestrel-mist",
    hex: "#F4F4F4",
    oklch: "oklch(0.96 0 0)",
    role: "Muted surface",
  },
  {
    id: "paper",
    name: "Paper",
    token: "--kestrel-paper",
    hex: "#FFFFFF",
    oklch: "oklch(1 0 0)",
    role: "Primary canvas",
  },
]

const typography: BrandTypeface[] = [
  {
    id: "sans",
    name: "Geist",
    role: "UI & editorial",
    stack: '"Geist", "Geist Variable", ui-sans-serif, system-ui, sans-serif',
    weights: [400, 500, 600, 700],
    sample: "Precision grids and neutral contrast built for quiet interfaces.",
    scale: [
      {
        id: "display",
        role: "Display",
        size: "1.75rem",
        lineHeight: "1.15",
        tracking: "-0.03em",
        sample: "Spatial clarity without ornament",
      },
      {
        id: "heading",
        role: "Heading",
        size: "1.25rem",
        lineHeight: "1.3",
        tracking: "-0.02em",
        sample: "Section hierarchy through weight",
      },
      {
        id: "body",
        role: "Body",
        size: "0.875rem",
        lineHeight: "1.5",
        sample: "Readable proportions on a strict 4px baseline.",
      },
      {
        id: "caption",
        role: "Caption",
        size: "0.75rem",
        lineHeight: "1.4",
        tracking: "0.01em",
        sample: "Secondary metadata and measurements",
      },
    ],
  },
  {
    id: "mono",
    name: "Geist Mono",
    role: "Code & tabular specs",
    stack: '"Geist Mono", "Geist Mono Variable", ui-monospace, SFMono-Regular, monospace',
    weights: [400, 500, 600],
    sample: "01 02 03 — oklch(0.209 0 0) · 17.8:1",
    scale: [
      { id: "code", role: "Code", size: "0.875rem", lineHeight: "1.5", sample: "const gridUnit = 4" },
      {
        id: "token",
        role: "Token",
        size: "0.75rem",
        lineHeight: "1.4",
        tracking: "0.02em",
        sample: "--kestrel-ink: #181818",
      },
    ],
  },
]

export function Example() {
  return (
    <div style={{ width: "min(100%, 44rem)", "min-width": "0" }}>
      <BrandKit name="Kestrel" version="v2.4" marks={marks} palette={palette} typography={typography} />
    </div>
  )
}
