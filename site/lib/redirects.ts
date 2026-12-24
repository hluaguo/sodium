import { getItem } from "./catalog.ts"

const formerComponents = [
  "password-strength",
  "upload-progress-card",
  "interactive-metric-card",
  "reorder-list",
  "collapsible-stack",
  "plan",
  "approval-request",
  "prompt-composer",
  "diff-review",
  "question-card",
  "terminal",
  "action-log",
  "outcome-summary",
  "scroll-reveal",
  "scroll-scene",
  "scroll-progress",
]
const formerBlocks = [
  "cursor-spotlight",
  "tilt-card",
  "morph-card",
  "flip-card",
  "stories",
  "tactile-carousel",
  "kinetic-headline",
  "card-stack",
  "morph-tray",
  "focus-grid",
  "connection-beam",
  "rolling-text",
  "text-scramble",
  "text-morph",
  "text-highlight",
  "flicker-grid",
  "orbit",
  "split-flap",
  "lens",
  "type-ring",
  "shine-text",
  "mosaic-reveal",
  "textured-progress",
  "relief-field",
  "moire-print",
  "perspective-grid",
  "ascii-cranes",
  "signal-field",
  "border-glow",
  "slat-reveal",
  "folio-turn",
  "project-index",
  "aurora",
  "marquee",
  "image-compare",
  "interactive-accordion-gallery",
]

export const redirects = new Map<string, string>([
  ...formerComponents.map((name) => [`/components/${name}`, `/blocks/${name}`] as const),
  ...formerBlocks.map((name) => [`/blocks/${name}`, `/components/${name}`] as const),
])

export function currentPath(path: string) {
  return redirects.get(path.replace(/\/+$/, "")) ?? path
}

const effectGroups = new Set([
  "Text & typography",
  "Fields & backgrounds",
  "Cards & image effects",
  "Scroll & interactive motion",
])
export function currentLocation(url: URL) {
  url.pathname = currentPath(url.pathname)
  const page = url.pathname.replace(/\/+$/, "")
  const anchor = url.hash.slice(1).replace(/^code-/, "")
  if ((page === "/primitives" || page === "/templates") && getItem(anchor)) {
    url.pathname = page + "/" + anchor
    url.hash = ""
  }
  if (url.pathname === "/frames" || url.pathname === "/frames/index.html") url.pathname = "/frames/"
  if (url.pathname === "/frames/" && url.hash.startsWith("#/")) {
    const [page, query = ""] = url.hash.slice(2).split("?")
    url.pathname += page === "agents" ? "films" : page
    url.search = query
    url.hash = ""
  }
  if (url.pathname.replace(/\/+$/, "") === "/blocks" && effectGroups.has(url.searchParams.get("group") ?? ""))
    url.pathname = "/components"
  return url
}
