export const isFrames = (href: string) => /^\/frames(?:[/?#]|$)/.test(href)

export const SECTIONS = [
  { href: "/library", label: "Library", match: (p: string) => p.startsWith("/library") },
  { href: "/primitives", label: "Primitives", match: (p: string) => p.startsWith("/primitives") },
  { href: "/components", label: "Components", match: (p: string) => p.startsWith("/components") },
  { href: "/blocks", label: "Blocks", match: (p: string) => p.startsWith("/blocks") },
  { href: "/templates", label: "Templates", match: (p: string) => p.startsWith("/templates") },
  { href: "/frames/", label: "Frames", match: isFrames },
  { href: "/docs", label: "Docs", match: (p: string) => /^\/(docs|recipes|playground)(\/|$)/.test(p) },
] as const
