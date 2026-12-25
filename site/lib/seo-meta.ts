import { itemHref, resourcesFor, getItem, type RegistryItem } from "./catalog.ts"
import { currentPath } from "./redirects.ts"
import { orderedBlocks, CATALOG_COMPONENTS, isMotion, MOTIONS, PRIMITIVES, TEMPLATES } from "./discovery.ts"
import { GUIDE_META, type GuideMeta } from "./guide-list.ts"
import { recipeDocs, recipeHref, recipes, type Recipe } from "../../sodium/registry/recipes.ts"
import { framePages } from "./frame-data.ts"
import { works, workHref, type Work } from "../playground/works.ts"

export const SITE_ORIGIN = "https://sodium-ui.dev"
export const SITE_NAME = "Sodium"
export const ALTERNATE_NAMES = ["Sodium UI", "Sodium Frames", "Sodium MCP"]
export const SITE_TITLE = "Sodium UI & Frames · React and Solid components and motion"
export const SITE_DESCRIPTION =
  "Sodium UI is a free, MIT-licensed set of React 19 and Solid 2 components, blocks and templates. Copy the source, test it with Sodium MCP or film it in Frames."
export const NOT_FOUND_TITLE = "Page not found · Sodium"
export const ROBOTS = "index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1"

export type Crumb = { name: string; path: string }
export type Alternate = { href: string; title: string }
export type FramePage = { id: string; name: string; description: string; layer: string }
export type PageMeta = {
  kind:
    | "home"
    | "library"
    | "frames"
    | "frame"
    | "guide"
    | "components"
    | "blocks"
    | "templates"
    | "recipes"
    | "recipe"
    | "playground"
    | "motion"
    | "primitives"
    | "primitive"
    | "component"
    | "block"
    | "template"
    | "brand"
    | "fix"
    | "solid"
  path: string
  title: string
  description: string
  crumbs: Crumb[]
  markdown: Alternate[]
  item?: RegistryItem
  guide?: GuideMeta
  recipe?: Recipe
  work?: Work
  frame?: FramePage
}

const HOME: Crumb = { name: SITE_NAME, path: "/" }
const COMPONENTS: Crumb = { name: "Components", path: "/components" }
const BLOCKS: Crumb = { name: "Blocks", path: "/blocks" }
const PRIMITIVES_CRUMB: Crumb = { name: "Primitives", path: "/primitives" }
const MOTION_CRUMB: Crumb = { name: "Motion and sound", path: "/motion" }
const TEMPLATES_CRUMB: Crumb = { name: "Templates", path: "/templates" }
const FRAMES: Crumb = { name: "Frames", path: "/frames/" }
const RECIPES: Crumb = { name: "Recipes", path: "/recipes" }
const PLAYGROUND: Crumb = { name: "Playground", path: "/playground" }
const DOCS: Crumb = { name: "Docs", path: "/docs" }
const LLMS: Alternate = { href: "/llms.txt", title: "Sodium for agents (llms.txt)" }

function itemMeta(item: RegistryItem): PageMeta {
  const markdown = (["react", "solid"] as const).map((framework) => ({
    href: resourcesFor(item, framework).docs!,
    title: `${item.title} for ${framework === "react" ? "React" : "Solid"} (Markdown)`,
  }))
  if (isMotion(item)) {
    return {
      kind: "primitive",
      path: itemHref(item),
      title: `${item.title} · Interface motion and sound · Sodium`,
      description: `${item.description} MIT-licensed CSS and TypeScript for React and Solid.`,
      crumbs: [HOME, MOTION_CRUMB, { name: item.title, path: itemHref(item) }],
      markdown,
      item,
    }
  }
  if (item.layer === "primitive") {
    return {
      kind: "primitive",
      path: itemHref(item),
      title: `${item.title} · Headless TypeScript primitive · Sodium`,
      description: `${item.description} Unstyled, MIT-licensed source for React and Solid.`,
      crumbs: [HOME, PRIMITIVES_CRUMB, { name: item.title, path: itemHref(item) }],
      markdown,
      item,
    }
  }
  if (item.layer === "component") {
    return {
      kind: "component",
      path: itemHref(item),
      title: `${item.title} · React and Solid component · Sodium`,
      description: `${item.description} Copy-in React and Solid source on UI SDK.`,
      crumbs: [HOME, COMPONENTS, { name: item.title, path: itemHref(item) }],
      markdown,
      item,
    }
  }
  if (item.layer === "template") {
    return {
      kind: "template",
      path: itemHref(item),
      title: `${item.title} · React and Solid page template · Sodium`,
      description: `${item.description} A free, MIT-licensed page template for React and Solid, composed from Sodium blocks.`,
      crumbs: [HOME, TEMPLATES_CRUMB, { name: item.title, path: itemHref(item) }],
      markdown,
      item,
    }
  }
  return {
    kind: "block",
    path: itemHref(item),
    title: `${item.title} · React and Solid block · Sodium`,
    description: `${item.description} A free, MIT-licensed block for React and Solid.`,
    crumbs: [HOME, BLOCKS, { name: item.title, path: itemHref(item) }],
    markdown,
    item,
  }
}

const FRAME_KINDS: Record<string, string> = {
  Primitives: "motion primitive",
  Sculptures: "3D sculpture",
  Motions: "product film shot",
  Transitions: "film transition",
  Sequences: "film sequence",
  BGM: "music rule",
}
export const frameKind = (frame: FramePage) => FRAME_KINDS[frame.layer] ?? "film piece"

const FRAME_GUIDES = [
  {
    slug: "make",
    name: "Make a launch video",
    description:
      "Type your app's name, add a screenshot and download a launch video with sound. It is made in your browser and nothing is uploaded.",
  },
  {
    slug: "guide",
    name: "Quick start",
    description: "Make your first product shot with Sodium Frames. Install the command, start a film and render it.",
  },
  {
    slug: "films",
    name: "Films",
    description:
      "Play and edit complete product films made with Sodium Frames. Move a named mark and copy the brief for an agent.",
  },
  {
    slug: "styles",
    name: "Styles",
    description:
      "Find an art direction for a product film, from a 1499 book page to Swiss posters. Each style names a piece and an edit to try.",
  },
]

function frameMeta(slug: string): PageMeta | undefined {
  const path = FRAMES.path + slug
  const frame = framePages.find((entry) => entry.id === slug)
  if (frame)
    return {
      kind: "frame",
      path,
      title: `${frame.name} · Editable ${frameKind(frame)} · Sodium Frames`,
      description: `${frame.description} Copy the TypeScript or render it with one command.`,
      crumbs: [HOME, FRAMES, { name: frame.name, path }],
      markdown: [LLMS],
      frame,
    }
  const guide = FRAME_GUIDES.find((entry) => entry.slug === slug)
  if (guide)
    return {
      kind: "frames",
      path,
      title: `${guide.name} · Sodium Frames`,
      description: guide.description,
      crumbs: [HOME, FRAMES, { name: guide.name, path }],
      markdown: [LLMS],
    }
}

function guideMeta(guide: GuideMeta): PageMeta {
  return {
    kind: "guide",
    path: guide.href,
    title: guide.pageTitle.includes(SITE_NAME) ? guide.pageTitle : `${guide.pageTitle} · Sodium`,
    description: guide.description,
    crumbs: guide.href === DOCS.path ? [HOME, DOCS] : [HOME, DOCS, { name: guide.title, path: guide.href }],
    markdown: [{ href: guide.markdown, title: `${guide.title} for agents` }],
    guide,
  }
}

export function pageMeta(pathname: string): PageMeta | undefined {
  const path = currentPath(pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname)
  if (path === "/") {
    return {
      kind: "home",
      path,
      title: SITE_TITLE,
      description: SITE_DESCRIPTION,
      crumbs: [],
      markdown: [LLMS],
    }
  }
  if (path === "/library" || path === "/frames") {
    const frames = path === "/frames"
    const canonical = frames ? "/frames/" : path
    return {
      kind: frames ? "frames" : "library",
      path: canonical,
      title: frames ? "Frames · Product motion and sound · Sodium" : "Library · Sodium UI and Frames",
      description: frames
        ? "Direct product films with Sodium Frames. Explore editable motions, sculptures, transitions, sequences and music frameworks."
        : "Browse Sodium UI primitives, components, blocks and templates for React and Solid next to the product films that use the same motion.",
      crumbs: [HOME, { name: frames ? "Frames" : "Library", path: canonical }],
      markdown: [LLMS],
    }
  }
  if (path.startsWith(FRAMES.path)) return frameMeta(path.slice(FRAMES.path.length))
  if (path === COMPONENTS.path) {
    return {
      kind: "components",
      path,
      title: `${CATALOG_COMPONENTS.length} React and Solid components · Sodium UI`,
      description: `Browse ${CATALOG_COMPONENTS.length} accessible React and Solid components in Sodium UI. Copy the source with CSS tokens or Tailwind v4, or find examples with Sodium MCP.`,
      crumbs: [HOME, COMPONENTS],
      markdown: [LLMS],
    }
  }
  if (path === BLOCKS.path) {
    return {
      kind: "blocks",
      path,
      title: "Application blocks for React and Solid · Sodium UI",
      description: `Explore ${orderedBlocks.length} free Sodium UI blocks for React and Solid, from sign-in forms to dashboards and agent workflows. Find and preview examples with Sodium MCP.`,
      crumbs: [HOME, BLOCKS],
      markdown: [LLMS],
    }
  }
  if (path === TEMPLATES_CRUMB.path) {
    return {
      kind: "templates",
      path,
      title: "Page templates for React and Solid · Sodium UI",
      description: `Explore ${TEMPLATES.length === 1 ? "a complete page" : `${TEMPLATES.length} complete pages`} for React and Solid built with Sodium UI blocks. Copy layouts and shared state or inspect the pages with Sodium MCP.`,
      crumbs: [HOME, TEMPLATES_CRUMB],
      markdown: [LLMS],
    }
  }
  if (path === MOTION_CRUMB.path) {
    return {
      kind: "motion",
      path,
      title: "Motion and sound for React and Solid · Sodium UI",
      description:
        "Play short interface motions with matching sounds from Sodium UI. Copy the CSS and TypeScript, use either half alone or find one with Sodium MCP. No audio files.",
      crumbs: [HOME, MOTION_CRUMB],
      markdown: [LLMS],
    }
  }
  if (path === PRIMITIVES_CRUMB.path) {
    return {
      kind: "primitives",
      path,
      title: "Headless primitives for React and Solid · Sodium UI",
      description: `Browse ${PRIMITIVES.length} unstyled TypeScript primitives in Sodium UI for controls, layout, motion and data. Download the source or look up usage with Sodium MCP.`,
      crumbs: [HOME, PRIMITIVES_CRUMB],
      markdown: [LLMS],
    }
  }
  if (path === PLAYGROUND.path || path.startsWith(PLAYGROUND.path + "/")) {
    const work = works.find((entry) => workHref(entry) === path)
    if (!work && path !== PLAYGROUND.path) return
    return {
      kind: "playground",
      path,
      work,
      title: work ? work.title + " · Sodium Playground" : "Playground · Sodium UI",
      description:
        work?.summary ??
        "Play with Sodium UI components in interactive scenes. Tune the motion, share a moment, copy a prompt for Sodium MCP or download the source.",
      crumbs: work ? [HOME, PLAYGROUND, { name: work.title, path }] : [HOME, PLAYGROUND],
      markdown: [],
    }
  }
  if (path === RECIPES.path) {
    return {
      kind: "recipes",
      path,
      title: "Practical recipes for React and Solid · Sodium UI",
      description:
        "Try Sodium UI recipes for React and Solid, from form validation and multi-select to CSV exports and async buttons. Copy the source or find recipes with Sodium MCP.",
      crumbs: [HOME, RECIPES],
      markdown: [{ href: "/docs/recipes.md", title: "UI recipes (Markdown)" }],
    }
  }
  if (path.startsWith("/recipes/")) {
    const recipe = recipes.find((entry) => recipeHref(entry) === path)
    if (!recipe) return
    return {
      kind: "recipe",
      recipe,
      path,
      title: recipe.title + " in React and Solid · Sodium",
      description: recipe.summary,
      crumbs: [HOME, RECIPES, { name: recipe.title, path }],
      markdown: [{ href: recipeDocs(recipe), title: recipe.title + " (Markdown)" }],
    }
  }
  if (path === "/fix") {
    return {
      kind: "fix",
      path,
      title: "Fix clunky motion in AI-made UI · Sodium",
      description:
        "Use a clunky app screen, flip it to the fixed version and feel the difference. Then add a free skill that finds and fixes the same faults in your project.",
      crumbs: [HOME, { name: "Fix clunky UI", path }],
      markdown: [LLMS],
    }
  }
  if (path === "/solid") {
    return {
      kind: "solid",
      path,
      title: "Solid 2 UI components, setup and live examples · Sodium",
      description:
        "Add UI components to a Solid 2 app with plain CSS or Tailwind CSS 4. Follow four setup steps, try live examples and copy the TypeScript source.",
      crumbs: [HOME, { name: "Solid 2", path }],
      markdown: [{ href: "/docs/solid.md", title: "Solid 2 setup (Markdown)" }],
    }
  }
  if (path === "/brand") {
    return {
      kind: "brand",
      path,
      title: "Brand kit · Sodium",
      description:
        "The Sodium brand kit: the Spectral Doublet mark, lockups, typography and warm mineral surfaces. Copy clean SVGs or CSS tokens.",
      crumbs: [HOME, { name: "Brand kit", path }],
      markdown: [],
    }
  }
  const guide = GUIDE_META.find((g) => g.href === path)
  if (guide) return guideMeta(guide)
  const match = path.match(/^\/(components|blocks|templates|primitives)\/([\w-]+)$/)
  const item = match && getItem(match[2])
  if (item && item.layer && itemHref(item) === path) return itemMeta(item)
  return undefined
}

export function sitePaths(): string[] {
  return [
    "/",
    "/fix",
    "/library",
    FRAMES.path,
    ...FRAME_GUIDES.map(({ slug }) => FRAMES.path + slug),
    ...framePages.map(({ id }) => FRAMES.path + id),
    ...GUIDE_META.map((g) => g.href),
    COMPONENTS.path,
    ...CATALOG_COMPONENTS.map(itemHref),
    BLOCKS.path,
    ...orderedBlocks.map(itemHref),
    TEMPLATES_CRUMB.path,
    ...TEMPLATES.map(itemHref),
    PLAYGROUND.path,
    ...works.map(workHref),
    RECIPES.path,
    ...recipes.map(recipeHref),
    MOTION_CRUMB.path,
    ...MOTIONS.map(itemHref),
    PRIMITIVES_CRUMB.path,
    ...PRIMITIVES.map(itemHref),
    "/solid",
    "/brand",
  ]
}

export const absoluteUrl = (path: string) => SITE_ORIGIN + (path === "/" ? "/" : path)

export const itemKind = (item: RegistryItem) =>
  isMotion(item)
    ? "motion and sound primitive"
    : item.layer === "primitive"
      ? "headless primitive"
      : item.layer === "template"
        ? "page template"
        : item.layer === "block"
          ? "application block"
          : item.category === "Motion"
            ? "motion component"
            : "component"

export function socialTitle(meta: PageMeta) {
  return meta.item?.title ?? meta.frame?.name ?? meta.guide?.title ?? meta.crumbs.at(-1)?.name ?? SITE_NAME
}

export function socialImage(meta?: PageMeta) {
  const home = !meta || meta.kind === "home"
  const type = meta?.frame ? "jpeg" : "png"
  const path = home ? "/og.png" : `/og${meta.path.replace(/\/$/, "")}.${type}`
  const alt = home
    ? "Sodium UI and Frames"
    : meta.kind === "playground" || meta.kind === "frames" || meta.kind === "frame" || meta.kind === "library"
      ? meta.title
      : `${socialTitle(meta)} · Sodium · React 19 and Solid 2`
  return { path, url: absoluteUrl(path), type: "image/" + type, alt }
}
