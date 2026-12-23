import type { PageMeta } from "../site/lib/seo-meta.ts"
import { works, type Work } from "../site/playground/works.ts"

const sidebar = ["site/lib/sidebar.tsx", "site/lib/toc.tsx"] as const
const component = ["site/pages/component.tsx", ...sidebar] as const
const frames = ["site/pages/frames.tsx"] as const
const recipes = ["site/pages/recipes.tsx"] as const
const entries = {
  home: ["site/pages/home.tsx"],
  library: ["site/pages/library.tsx"],
  frames,
  frame: frames,
  components: ["site/pages/catalog.tsx"],
  blocks: ["site/pages/blocks.tsx"],
  templates: ["site/pages/templates.tsx"],
  primitives: ["site/pages/primitives.tsx"],
  playground: ["site/pages/playground.tsx"],
  recipes,
  recipe: recipes,
  brand: ["site/pages/brand.tsx"],
  guide: ["site/pages/guides.tsx", ...sidebar],
  component,
  block: component,
  template: component,
} satisfies Record<PageMeta["kind"], readonly [string, ...string[]]>

const sceneEntry = (work: Work) => `site/playground/${work.slug}/index.tsx`
export const routeFiles = new Set<string>([...Object.values(entries).flat(), ...works.map(sceneEntry)])

export function routeEntryKeys(meta: PageMeta) {
  const keys = entries[meta.kind]
  if (meta.work) return [...keys, sceneEntry(meta.work)]
  if (meta.item) return [...keys, `api/${meta.item.name}`]
  return keys
}
