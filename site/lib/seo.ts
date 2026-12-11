/**
 * What each URL is called, how it is described and where it is canonical.
 * The app applies it on navigation; scripts/prerender.ts writes it into each
 * page's static HTML, sitemap and structured data. Imports stay relative with
 * extensions so Node can load this file.
 */
import { getItem, type RegistryItem } from "../../sodium/registry/registry.ts"
import { orderedBlocks, CATALOG_COMPONENTS, PRIMITIVES, TEMPLATES } from "./discovery.ts"
import { GUIDE_META, type GuideMeta } from "./guide-list.ts"

export const SITE_ORIGIN = "https://sodium-ui.dev"
export const SITE_NAME = "Sodium"
export const SITE_TITLE = "Sodium · React and Solid UI components for humans & agents"
export const SITE_DESCRIPTION =
  "MIT-licensed, copy-in React 19 and Solid 2 components, application blocks and motion effects on UI SDK. Style them with CSS tokens or Tailwind v4; AI agents can read and operate every control."
export const NOT_FOUND_TITLE = "Page not found · Sodium"
/** Indexable pages allow full-length snippets and large image previews in search and answer results. */
export const ROBOTS = "index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1"

export type Crumb = { name: string; path: string }
export type Alternate = { href: string; title: string }
export type PageMeta = {
  kind:
    | "home"
    | "guide"
    | "components"
    | "blocks"
    | "templates"
    | "primitives"
    | "component"
    | "block"
    | "template"
    | "brand"
  /** Canonical path, without a trailing slash. */
  path: string
  title: string
  description: string
  crumbs: Crumb[]
  /** Markdown twins of the page, for agents. */
  markdown: Alternate[]
  item?: RegistryItem
  guide?: GuideMeta
}

const HOME: Crumb = { name: SITE_NAME, path: "/" }
const COMPONENTS: Crumb = { name: "Components", path: "/components" }
const BLOCKS: Crumb = { name: "Blocks", path: "/blocks" }
const PRIMITIVES_CRUMB: Crumb = { name: "Primitives", path: "/primitives" }
const TEMPLATES_CRUMB: Crumb = { name: "Templates", path: "/templates" }
const DOCS: Crumb = { name: "Docs", path: "/docs" }
const LLMS: Alternate = { href: "/llms.txt", title: "Sodium for agents (llms.txt)" }

const isMotion = (item: RegistryItem) => item.category === "Motion"

function itemMeta(item: RegistryItem): PageMeta {
  const markdown = (["react", "solid"] as const).map((framework) => ({
    href: `/r/${framework}/${item.name}.md`,
    title: `${item.title} for ${framework === "react" ? "React" : "Solid"} (Markdown)`,
  }))
  if (!item.block) {
    return {
      kind: "component",
      path: `/components/${item.name}`,
      title: `${item.title} · React and Solid component · Sodium`,
      description: `${item.description} Copy-in React and Solid source on UI SDK.`,
      crumbs: [HOME, COMPONENTS, { name: item.title, path: `/components/${item.name}` }],
      markdown,
      item,
    }
  }
  if (item.layer === "template") {
    return {
      kind: "template",
      path: `/templates/${item.name}`,
      title: `${item.title} · React and Solid page template · Sodium`,
      description: `${item.description} A free, MIT-licensed page template for React and Solid, composed from Sodium blocks.`,
      crumbs: [HOME, TEMPLATES_CRUMB, { name: item.title, path: `/templates/${item.name}` }],
      markdown,
      item,
    }
  }
  const noun = isMotion(item) ? "motion effect" : "block"
  return {
    kind: "block",
    path: `/blocks/${item.name}`,
    title: `${item.title} · React and Solid ${noun} · Sodium`,
    description: `${item.description} A free, MIT-licensed ${noun} for React and Solid.`,
    crumbs: [HOME, BLOCKS, { name: item.title, path: `/blocks/${item.name}` }],
    markdown,
    item,
  }
}

function guideMeta(guide: GuideMeta): PageMeta {
  return {
    kind: "guide",
    path: guide.href,
    title: guide.title.includes(SITE_NAME) ? guide.title : `${guide.title} · Sodium`,
    description: guide.description,
    crumbs: guide.href === DOCS.path ? [HOME, DOCS] : [HOME, DOCS, { name: guide.title, path: guide.href }],
    markdown: [{ href: guide.markdown, title: `${guide.title} for agents` }],
    guide,
  }
}

/** Metadata for a pathname, or undefined when the app shows its not-found page. */
export function pageMeta(pathname: string): PageMeta | undefined {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname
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
  if (path === COMPONENTS.path) {
    return {
      kind: "components",
      path,
      title: `${CATALOG_COMPONENTS.length} React and Solid components · Sodium`,
      description: `Browse ${CATALOG_COMPONENTS.length} accessible React and Solid components, from buttons, selects and dialogs to date pickers and AI agent interfaces. Copy the source and style it with CSS tokens or Tailwind v4.`,
      crumbs: [HOME, COMPONENTS],
      markdown: [LLMS],
    }
  }
  if (path === BLOCKS.path) {
    return {
      kind: "blocks",
      path,
      title: "Blocks and motion effects for React and Solid · Sodium",
      description: `${orderedBlocks.length} free application blocks and motion effects for React and Solid: complete, MIT-licensed interfaces built from Sodium components that AI agents can operate.`,
      crumbs: [HOME, BLOCKS],
      markdown: [LLMS],
    }
  }
  if (path === TEMPLATES_CRUMB.path) {
    return {
      kind: "templates",
      path,
      title: "Page templates for React and Solid · Sodium",
      description: `${TEMPLATES.length === 1 ? "A complete page" : `${TEMPLATES.length} complete pages`} for React and Solid, composed from Sodium blocks: copy the layout and the state its blocks share.`,
      crumbs: [HOME, TEMPLATES_CRUMB],
      markdown: [LLMS],
    }
  }
  if (path === PRIMITIVES_CRUMB.path) {
    return {
      kind: "primitives",
      path,
      title: "Headless primitives for React and Solid · Sodium",
      description: `${PRIMITIVES.length} framework-free TypeScript behaviors behind Sodium components and blocks: FLIP layout animation, scroll spy, stick-to-bottom, clipboard, color scheme and more. Install each one on its own.`,
      crumbs: [HOME, PRIMITIVES_CRUMB],
      markdown: [LLMS],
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
  const match = path.match(/^\/(components|blocks|templates)\/([\w-]+)$/)
  const item = match && getItem(match[2])
  if (item && item.type === "registry:ui" && (match[1] === "templates") === (item.layer === "template"))
    return itemMeta(item)
  return undefined
}

/** Every canonical page, in sitemap order. */
export function sitePaths(): string[] {
  return [
    "/",
    ...GUIDE_META.map((g) => g.href),
    COMPONENTS.path,
    ...CATALOG_COMPONENTS.map((item) => `/components/${item.name}`),
    BLOCKS.path,
    ...orderedBlocks.map((item) => `/blocks/${item.name}`),
    TEMPLATES_CRUMB.path,
    ...TEMPLATES.map((item) => `/templates/${item.name}`),
    PRIMITIVES_CRUMB.path,
    "/brand",
  ]
}

export const absoluteUrl = (path: string) => SITE_ORIGIN + (path === "/" ? "/" : path)

/** Set a head tag's value, creating it when the page shipped without one (404.html). */
function setAttr(selector: string, attr: string, value: string) {
  let el = document.head.querySelector(selector)
  if (!el) {
    const [, tag, key, name] = selector.match(/^(\w+)\[(\w+)="([^"]+)"\]$/)!
    el = document.head.appendChild(document.createElement(tag))
    el.setAttribute(key, name)
  }
  el.setAttribute(attr, value)
}

/** Keep the document head in step with client-side navigation. */
export function applyHead(meta: PageMeta | undefined) {
  const title = meta?.title ?? NOT_FOUND_TITLE
  const description = meta?.description ?? SITE_DESCRIPTION
  const url = meta ? absoluteUrl(meta.path) : SITE_ORIGIN + location.pathname
  document.title = title
  setAttr('meta[name="description"]', "content", description)
  setAttr('link[rel="canonical"]', "href", url)
  setAttr('meta[property="og:title"]', "content", title)
  setAttr('meta[property="og:description"]', "content", description)
  setAttr('meta[property="og:url"]', "content", url)
  setAttr('meta[name="robots"]', "content", meta ? ROBOTS : "noindex")
  for (const link of document.head.querySelectorAll('link[rel="alternate"][type="text/markdown"]')) link.remove()
  for (const alternate of meta?.markdown ?? []) {
    if (!alternate.href.endsWith(".md")) continue
    document.head.append(
      Object.assign(document.createElement("link"), {
        rel: "alternate",
        type: "text/markdown",
        href: alternate.href,
        title: alternate.title,
      }),
    )
  }
}
