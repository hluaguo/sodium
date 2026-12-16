import { Portfolio, type PortfolioProfile, type PortfolioProject, type PortfolioRole } from "@/components/ui/portfolio"

const svg = (viewBox: string, body: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${body}</svg>`)}`

const avatar = svg(
  "0 0 64 64",
  '<rect width="64" height="64" fill="#181818"/><path d="M9 44V20l10 12 10-12v24" fill="none" stroke="white" stroke-width="5"/><ellipse cx="44" cy="32" rx="9" ry="12" fill="none" stroke="white" stroke-width="5"/>',
)
const repeat = (count: number, draw: (index: number) => string) =>
  Array.from({ length: count }, (_, i) => draw(i)).join("")
const gray = (value: number) => "#" + Math.round(value).toString(16).padStart(2, "0").repeat(3)

function plate(alt: string, planes: string[], paper = "#171717") {
  const src = svg(
    "-540 -360 1080 720",
    `<rect x="-540" y="-360" width="1080" height="720" fill="${paper}"/>${planes.join("")}`,
  )
  return {
    media: { kind: "image" as const, src, alt },
    planes: planes.map((plane) => svg("-410 -328 820 656", plane)),
  }
}

const orbit = (side: number) =>
  `<g transform="rotate(-23)">${repeat(70, (i) => {
    const offset = ((Math.floor(i / 2) + 0.5) * Math.PI) / 70
    const angle = (side * Math.PI) / 2 + (i % 2 ? 1 : -1) * (side < 0 ? offset : Math.PI / 2 - offset)
    const x = Math.cos(angle)
    const y = Math.sin(angle)
    const a = Math.cos(angle / 2 + 0.4)
    const b = Math.sin(angle / 2 + 0.4)
    const basis = [a * x, a * y * 0.72 - b * 0.694, -b * x, -b * y * 0.72 - a * 0.694, x * 251, y * 181]
      .map((n) => n.toFixed(3))
      .join(" ")
    const tone = 20 + 200 * Math.pow(Math.cos(angle + 0.7), 4)
    return `<rect transform="matrix(${basis})" x="-106" y="-78" width="212" height="156" rx="25" fill="${gray(tone)}" stroke="#fafafa" stroke-width="3"/>`
  })}</g>`

const relay = (start: number) =>
  repeat(14, (i) => {
    const step = i + start
    const rise = 168 - step * 12
    return `<g transform="translate(0 ${rise}) scale(1 .4) rotate(${step * 3.6 - 94})"><rect x="-210" y="-179" width="420" height="358" rx="32" fill="${gray(29 + step * 4)}" stroke="white" stroke-width="4"/><rect x="-126" y="-88" width="252" height="176" rx="24" fill="#181818" stroke="#ddd" stroke-width="2"/></g>`
  })

const forma = (start: number) =>
  repeat(18, (i) => {
    const block = i + start
    const row = Math.floor((block % 9) / 3)
    const column = block % 3
    const level = Math.floor(block / 9)
    const tone = 52 + ((row + level + column) % 3) * 63
    return `<g transform="translate(${(column - row) * 102} ${(column + row - 2) * 40 + (1.5 - level) * 80 - 32})" stroke="#111" stroke-width="2"><path d="M0-36 90 0 0 36-90 0Z" fill="${gray(tone + 66)}"/><path d="M0 36 90 0v64L0 100Z" fill="${gray(tone)}"/><path d="M0 36-90 0v64L0 100Z" fill="${gray(tone - 28)}"/></g>`
  })

const typeLab = repeat(
  32,
  (i) =>
    `<path transform="translate(${-215 + i * 5} ${-110 - i * 4})" d="M0 340V0h148c164 0 180 164 65 206l92 134H182l-67-108h-14v108ZM101 86v68h38c57 0 57-68 0-68Z" fill="#171717" fill-rule="evenodd" stroke="${gray(86 + i * 5)}" stroke-width="2.5"/>`,
)
const tidal = repeat(
  64,
  (i) =>
    `<path d="M-400 ${i * 5 - 46} C-200 ${i * 5 - 570} 180 ${585 - i * 6} 400 ${i * 4 - 225}" stroke="#191919" stroke-width="2" fill="none"/>`,
)
const afterimage = repeat(
  48,
  (i) =>
    `<ellipse transform="rotate(${i * 3.75})" rx="${240 + 36 * Math.sin((i * Math.PI) / 6)}" ry="88" fill="none" stroke="#f5f5f5" stroke-width="2.5"/>`,
)

const projects: PortfolioProject[] = [
  {
    id: "relay",
    title: "Relay",
    meta: "Product / 2026",
    href: "#portfolio-work",
    tags: ["Product"],
    ...plate("A stack of perforated graphite sheets spirals upwards", [relay(0), relay(14)], "#ededed"),
    caseStudy: {
      role: "Design lead",
      year: "2026",
      impact: "42% faster debugging",
      notes:
        "I sat with engineers as they traced failed requests across services. We put the last successful response alongside the failure and linked each changed field to the line that produced it.",
    },
  },
  {
    id: "orbit",
    title: "Orbit Planner",
    meta: "Mobile / 2026",
    href: "#portfolio-work",
    tags: ["Mobile", "Product"],
    ...plate("A silver ribbon of fine folded plates twists into a ring", [orbit(-1), orbit(1)]),
    caseStudy: {
      role: "Product designer",
      year: "2026",
      impact: "31% fewer missed transfers",
      notes:
        "A departure time means little when the next platform is a ten-minute walk away. I prototyped a transfer clock that subtracts walking time and tested it with commuters at three Lisbon stations.",
    },
  },
  {
    id: "forma",
    title: "Forma",
    meta: "Systems / 2025",
    href: "#portfolio-work",
    tags: ["Systems"],
    ...plate("An exploded isometric cube built from thirty-six blocks", [forma(0), forma(18)], "#e9e9e9"),
    caseStudy: {
      role: "Design systems lead",
      year: "2025",
      impact: "68 components across 8 teams",
      notes:
        "I audited every control in our desktop apps with the engineers who maintained them. We agreed on a keyboard model first, then replaced local variants with a shared set of parts and tokens.",
    },
  },
  {
    id: "type-lab",
    title: "Type Lab",
    meta: "Experiments / 2025",
    href: "#portfolio-work",
    tags: ["Experiments"],
    ...plate("An outline letter R extruded in silver lines", [typeLab]),
    caseStudy: {
      role: "Designer and developer",
      year: "2025",
      impact: "26 kinetic letterforms",
      notes:
        "I drew a display alphabet and wrote a small tool to displace each outline in depth. Moving a single point changes the spacing of every layer, so the counter stays legible as the letter turns.",
    },
  },
  {
    id: "tidal",
    title: "Tidal",
    meta: "Mobile / 2024",
    href: "#portfolio-work",
    tags: ["Mobile", "Experiments"],
    ...plate("Fine black curves converge into a rolling wave", [tidal], "#ededed"),
    caseStudy: {
      role: "Interaction designer",
      year: "2024",
      impact: "12 coastal stations",
      notes:
        "I spent a season recording how surfers read tide tables along the Portuguese coast. Dragging a thumb along the waterline now reveals wave height and wind direction for any hour, even offline.",
    },
  },
  {
    id: "afterimage",
    title: "Afterimage",
    meta: "Experiments / 2023",
    href: "#portfolio-work",
    tags: ["Experiments", "Systems"],
    ...plate("Overlapping white ellipses form a six-petal rosette", [afterimage]),
    caseStudy: {
      role: "Creative developer",
      year: "2023",
      impact: "18 open-source studies",
      notes:
        "I wrote these motion studies for a workshop on optical rhythm. Each study exposes a small set of controls so students can trace the effect of changing one interval or angle at a time.",
    },
  },
]

const profile: PortfolioProfile = {
  name: "Mira Okafor",
  role: "Product designer in Lisbon",
  avatar: { src: avatar, alt: "" },
  bio: [
    "I design tools for people who work with complex information, from engineers tracing a fault to commuters catching the last train.",
    "At Halcyon Labs I lead product design and build the prototypes we test with developers.",
  ],
  disciplines: ["Product design", "Design systems", "Creative coding"],
  email: "mira@example.com",
  links: [
    { label: "GitHub", href: "https://github.com/" },
    { label: "LinkedIn", href: "https://www.linkedin.com/" },
    { label: "Are.na", href: "https://www.are.na/" },
  ],
}

const experience: PortfolioRole[] = [
  {
    id: "halcyon",
    org: "Halcyon Labs",
    role: "Lead product designer",
    period: "2023 — Now",
    current: true,
    summary:
      "I lead a team of four designing API tools. Our new trace viewer cut the time engineers spend isolating a failed request by 42%.",
  },
  {
    id: "paper-street",
    org: "Paper Street Press",
    role: "Senior product designer",
    period: "2020 — 2023",
    summary:
      "I designed shared annotations for 120 independent publishers and made it possible to follow an edit from manuscript to print.",
  },
  {
    id: "lumen",
    org: "Lumen Transit",
    role: "Product designer",
    period: "2017 — 2020",
    summary:
      "I worked with riders and station staff to bring live departures to 46 platforms across the Lisbon network.",
  },
  {
    id: "offset",
    org: "Offset Studio",
    role: "Interaction designer",
    period: "2015 — 2017",
    summary:
      "I built touchscreen guides for six museum exhibitions, including a sound archive visitors could browse by neighbourhood.",
  },
]

const metrics = [
  { value: 24, label: "Products shipped" },
  { value: 6, label: "Design systems" },
  { value: 11, label: "Years in practice" },
  { value: 18, label: "Open-source studies" },
]

const capabilities = [
  { title: "Product design", detail: "Field research, workflows, interfaces" },
  { title: "Design systems", detail: "Tokens, components, accessibility" },
  { title: "Prototyping", detail: "Interaction, motion, creative coding" },
]

const recognition = [
  { title: "Reading a trace", detail: "Config Lisbon · Talk", year: "2026" },
  { title: "Forma", detail: "European Design Awards · Silver", year: "2025" },
  { title: "Optical rhythm", detail: "OFFF Barcelona · Workshop", year: "2024" },
]

export function Example(props: { headingLevel?: 1 | 2 | 3 } = {}) {
  return (
    <Portfolio
      headingLevel={props.headingLevel}
      profile={profile}
      projects={projects}
      featured={["orbit", "relay", "forma"]}
      metrics={metrics}
      experience={experience}
      capabilities={capabilities}
      recognition={recognition}
      status={{ label: "Available for work", status: "success" }}
      time={{ timeZone: "Europe/Lisbon", city: "Lisbon" }}
      theme={{ storageKey: "sodium-theme" }}
    />
  )
}
