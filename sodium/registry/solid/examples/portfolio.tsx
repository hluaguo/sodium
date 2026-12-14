import { Portfolio, type PortfolioProfile, type PortfolioRole } from "@/components/ui/portfolio"
import type { WorkGridProject } from "@/components/ui/work-grid"

const avatar = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#2a2a2a"/><circle cx="32" cy="26" r="11" fill="#d9d9d9"/><path d="M12 60c2-12 10-18 20-18s18 6 20 18" fill="#d9d9d9"/></svg>`,
)}`

const plate = (body: string, fill: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 360"><rect width="480" height="360" fill="${fill}"/>${body}</svg>`)}`
const rings = plate(
  `<g fill="none" stroke="#e6e6e6" stroke-width="1.5">${Array.from({ length: 9 }, (_, i) => `<circle cx="240" cy="180" r="${24 + i * 18}"/>`).join("")}</g>`,
  "#1f1f1f",
)
const columns = plate(
  `<g fill="#232323">${Array.from({ length: 7 }, (_, i) => `<rect x="${84 + i * 46}" y="${96 + (i % 3) * 22}" width="28" height="${168 - (i % 3) * 22}" rx="4"/>`).join("")}</g>`,
  "#ececec",
)
const grid = plate(
  `<g fill="#dcdcdc">${Array.from({ length: 48 }, (_, i) => `<rect x="${96 + (i % 8) * 38}" y="${88 + Math.floor(i / 8) * 32}" width="${i % 5 ? 12 : 26}" height="12" rx="2"/>`).join("")}</g>`,
  "#2a2a2a",
)
const wave = plate(
  `<g fill="none" stroke="#2b2b2b" stroke-width="1.5">${Array.from({ length: 8 }, (_, i) => `<path d="M60 ${120 + i * 16} C 160 ${60 + i * 16}, 320 ${200 + i * 16}, 420 ${120 + i * 16}"/>`).join("")}</g>`,
  "#f1f1f1",
)

const projects: WorkGridProject[] = [
  {
    id: "orbit",
    title: "Orbit planner",
    meta: "Shipped 2026",
    href: "#orbit",
    tags: ["Product", "Mobile"],
    media: { kind: "image", src: rings, alt: "Concentric rings on a dark plate" },
  },
  {
    id: "ledger",
    title: "Ledger",
    meta: "Concept 2025",
    href: "#ledger",
    tags: ["Product"],
    media: { kind: "image", src: columns, alt: "Rising grey columns on a light plate" },
  },
  {
    id: "type-lab",
    title: "Type lab",
    meta: "Side project",
    href: "#type-lab",
    tags: ["Experiments"],
    media: { kind: "image", src: grid, alt: "A grid of small light marks on a dark plate" },
  },
  {
    id: "tidal",
    title: "Tidal",
    meta: "Shipped 2024",
    href: "#tidal",
    tags: ["Mobile", "Experiments"],
    media: { kind: "image", src: wave, alt: "Layered curves on a light plate" },
  },
]

const experience: PortfolioRole[] = [
  {
    id: "halcyon",
    org: "Halcyon Labs",
    role: "Lead product designer",
    period: "2023 — Now",
    current: true,
    summary: "Leads design for a desktop workspace that teams use to test and debug APIs.",
  },
  {
    id: "paper-street",
    org: "Paper Street Press",
    role: "Senior product designer",
    period: "2020 — 2023",
    summary: "Designed reading and shared annotation tools for a publishing platform.",
  },
  {
    id: "lumen",
    org: "Lumen Transit",
    role: "Product designer",
    period: "2017 — 2020",
    summary: "Designed trip planning and live departure boards for a city transit app.",
  },
]

const profile: PortfolioProfile = {
  name: "Mira Okafor",
  role: "Product designer in Lisbon",
  avatar: { src: avatar, alt: "" },
  bio: [
    "I design calm tools for people who work with a lot of information, and I build the prototypes myself.",
    "Lately that means desktop software for developers, and the design systems that keep it consistent.",
  ],
  email: "hello@example.com",
  links: [
    { label: "Read.cv", href: "#read-cv" },
    { label: "GitHub", href: "#github" },
  ],
}

export function Example(props: { headingLevel?: 1 | 2 | 3 } = {}) {
  return (
    <div style={{ width: "100%", "border-radius": "var(--sd-radius-xl)" }}>
      <Portfolio
        headingLevel={props.headingLevel}
        profile={profile}
        projects={projects}
        experience={experience}
        status={{ label: "Available for work", status: "success" }}
        time={{ timeZone: "Europe/Lisbon", city: "Lisbon" }}
        theme={{ storageKey: "sodium-theme" }}
      />
    </div>
  )
}
