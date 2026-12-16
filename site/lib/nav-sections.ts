export const SECTIONS = [
  {
    href: "/primitives",
    label: "Primitives",
    shortLabel: "Prims",
    icon: "primitives",
    match: (p: string) => p.startsWith("/primitives"),
  },
  {
    href: "/components",
    label: "Components",
    shortLabel: "Comps",
    icon: "components",
    match: (p: string) => p.startsWith("/components"),
  },
  {
    href: "/blocks",
    label: "Blocks",
    shortLabel: "Blocks",
    icon: "blocks",
    match: (p: string) => p.startsWith("/blocks"),
  },
  {
    href: "/templates",
    label: "Templates",
    shortLabel: "Pages",
    icon: "templates",
    match: (p: string) => p.startsWith("/templates"),
  },
  {
    href: "/docs",
    label: "Docs",
    shortLabel: "Docs",
    icon: "docs",
    match: (p: string) => p === "/docs" || p.startsWith("/docs/") || p === "/recipes" || p.startsWith("/recipes/"),
  },
] as const
