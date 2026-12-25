import type { LibraryItem } from "./library-index.ts"

export type Kind = "all" | "interface" | "motion" | "frames"
export type Size = "any" | "part" | "piece" | "section" | "whole"
export type Place = { kind: Kind; size: Size }

export const KINDS: { value: Kind; label: string }[] = [
  { value: "all", label: "All" },
  { value: "interface", label: "Interface" },
  { value: "motion", label: "Motion" },
  { value: "frames", label: "Frames" },
]
export const SIZES: { value: Size; label: string; hint: string }[] = [
  { value: "any", label: "Any size", hint: "Every size" },
  { value: "part", label: "Part", hint: "Unstyled primitives, motions, single operations and music rules" },
  { value: "piece", label: "Piece", hint: "Components, transitions and sculptures" },
  { value: "section", label: "Section", hint: "Blocks and film shots" },
  { value: "whole", label: "Whole", hint: "Page templates and film sequences" },
]

const interfacePaths: Record<Size, string> = {
  any: "/library?kind=interface",
  part: "/primitives",
  piece: "/components",
  section: "/blocks",
  whole: "/templates",
}
const nouns: Record<Kind, Record<Size, string>> = {
  all: { any: "items", part: "parts", piece: "pieces", section: "sections", whole: "whole pages and films" },
  interface: { any: "items", part: "primitives", piece: "components", section: "blocks", whole: "templates" },
  motion: { any: "motions", part: "motions", piece: "motions", section: "motions", whole: "motions" },
  frames: {
    any: "frames",
    part: "operations and music rules",
    piece: "transitions and sculptures",
    section: "shots",
    whole: "sequences",
  },
}

export const JOBS: Record<string, string[]> = {
  "Agent app": [
    "template:agent-studio",
    "template:ai-chat",
    "block:agent-composer",
    "component:conversation",
    "component:message",
    "component:thinking-indicator",
    "component:tool-call",
    "block:plan",
    "block:approval-request",
    "block:diff-review",
    "block:execution-inspector",
    "component:run-status",
    "block:outcome-summary",
    "frame:question-field",
    "frame:terminal-build",
    "frame:two-cursors",
  ],
  Dashboard: [
    "template:site-analytics",
    "block:usage-dashboard",
    "block:metric-explorer",
    "component:line-chart",
    "component:data-table",
    "block:activity-heatmap",
    "component:sparkline",
    "block:ranked-breakdown",
    "component:date-picker",
    "component:segmented-control",
    "block:status-page",
    "frame:tide-curve",
    "frame:year-sheet",
  ],
  "Landing page": [
    "template:saas-landing",
    "template:product-landing",
    "template:event-landing",
    "block:navbar",
    "component:kinetic-headline",
    "component:marquee",
    "component:orbit",
    "component:tilt-card",
    "block:scroll-scene",
    "block:subscription-plans",
    "block:changelog-feed",
    "frame:browser-scroll",
    "frame:through-button",
  ],
  "Sign up and pay": [
    "block:sign-in",
    "component:password-strength",
    "component:otp-input",
    "block:setup-checklist",
    "block:subscription-plans",
    "block:usage-slider-calculator",
    "block:order-tracker",
    "block:account-settings",
    "component:toast",
    "frame:receipt",
  ],
  "Launch film": [
    "frame:home-by-six",
    "frame:film-title",
    "frame:swiss-numeral",
    "frame:kiln-turn",
    "frame:through-button",
    "frame:through-letter",
    "frame:label-to-sleeve",
    "frame:split-flap",
    "frame:out-of-office",
    "frame:every-window",
    "frame:last-word",
    "frame:full-stop",
    "block:motion-editor",
  ],
}

export const placeOf = (item: Pick<LibraryItem, "group" | "type">): Place =>
  item.group === "Frames" ? { kind: "frames", size: frameSizes[item.type] ?? "section" } : collections[item.group]!
const frameSizes: Record<string, Size> = {
  "Motion primitive": "part",
  "Music rule": "part",
  Transition: "piece",
  Sculpture: "piece",
  Motion: "section",
  Sequence: "whole",
}
export const frameType = (layer: string) =>
  layer === "BGM" ? "Music rule" : layer === "Primitives" ? "Motion primitive" : layer.slice(0, -1)

export function groupBy<T>(items: T[], name: (item: T) => string) {
  const groups = new Map<string, T[]>()
  for (const item of items) groups.set(name(item), [...(groups.get(name(item)) ?? []), item])
  return Array.from(groups, ([title, items]) => ({ title, items }))
}
export const within = (place: Place, item: Place) =>
  (place.kind === "all" || place.kind === item.kind) && (place.size === "any" || place.size === item.size)
export const noun = ({ kind, size }: Place) => nouns[kind][size]

const shelves = new Set(["/library", "/motion", "/frames", ...Object.values(interfacePaths).slice(1)])
export const isShelf = (pathname: string) => shelves.has(pathname.replace(/\/+$/, ""))

const collections: Record<string, Place> = {
  Frames: { kind: "frames", size: "any" },
  Motion: { kind: "motion", size: "part" },
  Primitives: { kind: "interface", size: "part" },
  Components: { kind: "interface", size: "piece" },
  Blocks: { kind: "interface", size: "section" },
  Templates: { kind: "interface", size: "whole" },
}

export function shelfHref({ kind, size }: Place) {
  if (kind === "interface") return interfacePaths[size]
  if (kind === "motion") return "/motion"
  const query = size === "any" ? "" : "?size=" + size
  return (kind === "frames" ? "/frames/" : "/library") + query
}

export function readPlace(pathname: string, params: URLSearchParams): Place {
  const path = pathname.replace(/\/+$/, "")
  const asked = SIZES.find(({ value }) => value === params.get("size"))?.value ?? "any"
  if (path === "/motion") return { kind: "motion", size: "any" }
  if (path === "/frames") return { kind: "frames", size: frameSizes[frameType(params.get("layer") ?? "")] ?? asked }
  const size = (Object.keys(interfacePaths) as Size[]).find((key) => interfacePaths[key] === path)
  if (size) return { kind: "interface", size }
  const old = collections[params.get("group") ?? ""]
  if (old) return old
  return { kind: KINDS.find(({ value }) => value === params.get("kind"))?.value ?? "all", size: asked }
}

export const shelfTitle = ({ kind, size }: Place) =>
  kind === "motion"
    ? "Motion"
    : kind === "frames"
      ? "Frames"
      : kind === "interface" && size !== "any"
        ? { part: "Primitives", piece: "Components", section: "Blocks", whole: "Templates" }[size]
        : "Library"
