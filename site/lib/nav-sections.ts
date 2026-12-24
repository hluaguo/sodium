export const isFrames = (href: string) => /^\/frames(?:[/?#]|$)/.test(href)

export const LIBRARY_TYPES = [
  { href: "/frames/", label: "Frames" },
  { href: "/motion", label: "Motion and sound" },
  { href: "/components", label: "Components" },
  { href: "/blocks", label: "Blocks" },
  { href: "/templates", label: "Templates" },
  { href: "/primitives", label: "Primitives" },
] as const

export const SECTIONS = [
  {
    href: "/library",
    label: "Library",
    match: (p: string) => isFrames(p) || /^\/(library|motion|primitives|components|blocks|templates)(\/|$)/.test(p),
  },
  { href: "/playground", label: "Playground", match: (p: string) => p.startsWith("/playground") },
  { href: "/docs", label: "Docs", match: (p: string) => /^\/(docs|recipes)(\/|$)/.test(p) },
] as const
