import type { PageMeta } from "../site/lib/seo-meta.ts"
import { works, type Work } from "../site/playground/works.ts"

const sidebar = ["site/lib/sidebar.tsx", "site/lib/toc.tsx"] as const
const bench = ["site/lib/bench-list.tsx"] as const
const component = ["site/pages/component.tsx", ...bench] as const
const shelf = ["site/pages/shelf.tsx"] as const
const recipes = ["site/pages/recipes.tsx"] as const
const entries = {
  home: ["site/pages/home.tsx"],
  library: shelf,
  frames: ["site/pages/frames.tsx"],
  frame: ["site/pages/frames.tsx", ...bench],
  components: shelf,
  blocks: shelf,
  templates: shelf,
  motion: shelf,
  primitives: shelf,
  primitive: ["site/pages/primitive.tsx", ...bench],
  playground: ["site/pages/playground.tsx"],
  recipes,
  recipe: recipes,
  brand: ["site/pages/brand.tsx"],
  fix: ["site/pages/fix.tsx"],
  solid: ["site/pages/solid.tsx"],
  guide: ["site/pages/guides.tsx", ...sidebar],
  component,
  block: component,
  template: component,
} satisfies Record<PageMeta["kind"], readonly [string, ...string[]]>

const sceneEntry = (work: Work) => `site/playground/${work.slug}/index.tsx`
export const routeFiles = new Set<string>([...Object.values(entries).flat(), ...works.map(sceneEntry)])

export function routeEntryKeys(meta: PageMeta) {
  const keys = meta.path === "/frames/" ? shelf : entries[meta.kind]
  if (meta.work) return [...keys, sceneEntry(meta.work)]
  if (meta.item) return [...keys, `api/${meta.item.name}`]
  return keys
}
