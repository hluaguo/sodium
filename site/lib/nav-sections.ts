export const isFrames = (href: string) => /^\/frames(?:[/?#]|$)/.test(href)

export const LIBRARY_TYPES = [
  { href: "/frames/", label: "Frames", more: "Films, styles and guide" },
  { href: "/components", label: "Components", more: "Browse by family" },
  { href: "/blocks", label: "Blocks", more: "Browse by task" },
  { href: "/templates", label: "Templates", more: "Open full pages" },
  { href: "/primitives", label: "Primitives", more: "Read the source" },
] as const

export const SECTIONS = [
  {
    href: "/library",
    label: "Library",
    match: (p: string) => isFrames(p) || /^\/(library|primitives|components|blocks|templates)(\/|$)/.test(p),
  },
  { href: "/playground", label: "Playground", match: (p: string) => p.startsWith("/playground") },
  { href: "/docs", label: "Docs", match: (p: string) => /^\/(docs|recipes)(\/|$)/.test(p) },
] as const
