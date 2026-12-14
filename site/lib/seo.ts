import { itemHref, resourcesFor, getItem, type RegistryItem } from "./catalog.ts"
import { REPOSITORY } from "./repository.ts"
import { FAQ } from "./faq.ts"
import { familyOf, orderedBlocks, CATALOG_COMPONENTS, PRIMITIVES, TEMPLATES } from "./discovery.ts"
import { GUIDE_META, type GuideMeta } from "./guide-list.ts"
import { recipeDocs, recipeHref, recipes, type Recipe } from "../../sodium/registry/recipes.ts"

export const SITE_ORIGIN = "https://sodium-ui.dev"
export const SITE_NAME = "Sodium"
export const SITE_TITLE = "Sodium · React and Solid UI components for humans & agents"
export const SITE_DESCRIPTION =
  "MIT-licensed, copy-in React 19 and Solid 2 components, application blocks and motion effects on UI SDK. Style them with CSS tokens or Tailwind v4; AI agents can read and operate every control."
export const NOT_FOUND_TITLE = "Page not found · Sodium"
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
    | "recipes"
    | "recipe"
    | "primitives"
    | "component"
    | "block"
    | "template"
    | "brand"
    | "starter"
  path: string
  title: string
  description: string
  crumbs: Crumb[]
  markdown: Alternate[]
  item?: RegistryItem
  guide?: GuideMeta
  recipe?: Recipe
}

const HOME: Crumb = { name: SITE_NAME, path: "/" }
const COMPONENTS: Crumb = { name: "Components", path: "/components" }
const BLOCKS: Crumb = { name: "Blocks", path: "/blocks" }
const PRIMITIVES_CRUMB: Crumb = { name: "Primitives", path: "/primitives" }
const TEMPLATES_CRUMB: Crumb = { name: "Templates", path: "/templates" }
const RECIPES: Crumb = { name: "Recipes", path: "/recipes" }
const DOCS: Crumb = { name: "Docs", path: "/docs" }
const LLMS: Alternate = { href: "/llms.txt", title: "Sodium for agents (llms.txt)" }

const isMotion = (item: RegistryItem) => item.category === "Motion"

function itemMeta(item: RegistryItem): PageMeta {
  const markdown = (["react", "solid"] as const).map((framework) => ({
    href: resourcesFor(item, framework).docs!,
    title: `${item.title} for ${framework === "react" ? "React" : "Solid"} (Markdown)`,
  }))
  if (!item.block) {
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
  const noun = isMotion(item) ? "motion effect" : "block"
  return {
    kind: "block",
    path: itemHref(item),
    title: `${item.title} · React and Solid ${noun} · Sodium`,
    description: `${item.description} A free, MIT-licensed ${noun} for React and Solid.`,
    crumbs: [HOME, BLOCKS, { name: item.title, path: itemHref(item) }],
    markdown,
    item,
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
      description: `${PRIMITIVES.length} headless TypeScript helpers for layout, motion, scheduling, data export and more. Copy a usage example or download the source with its dependencies.`,
      crumbs: [HOME, PRIMITIVES_CRUMB],
      markdown: [LLMS],
    }
  }
  if (path === RECIPES.path) {
    return {
      kind: "recipes",
      path,
      title: "Practical UI recipes for React and Solid · Sodium",
      description:
        "Try working React and Solid examples for charts, CSV exports, file previews, booking calendars, undo and agent approvals. Copy the code or download a project.",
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
  if (path === "/starter") {
    return {
      kind: "starter",
      path,
      title: "React and Solid Vite project starter · Sodium",
      description:
        "Arrange live examples into a responsive page or gallery, preview phone layouts and download a React or Solid Vite project with CSS variables or Tailwind CSS.",
      crumbs: [HOME, { name: "Project starter", path }],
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
  if (item && item.type === "registry:ui" && itemHref(item) === path) return itemMeta(item)
  return undefined
}

export function sitePaths(): string[] {
  return [
    "/",
    ...GUIDE_META.map((g) => g.href),
    COMPONENTS.path,
    ...CATALOG_COMPONENTS.map(itemHref),
    BLOCKS.path,
    ...orderedBlocks.map(itemHref),
    TEMPLATES_CRUMB.path,
    ...TEMPLATES.map(itemHref),
    RECIPES.path,
    ...recipes.map(recipeHref),
    PRIMITIVES_CRUMB.path,
    "/starter",
    "/brand",
  ]
}

export const absoluteUrl = (path: string) => SITE_ORIGIN + (path === "/" ? "/" : path)

const LICENSE = "https://opensource.org/licenses/MIT"

export const itemKind = (item: RegistryItem) =>
  item.layer === "template"
    ? "page template"
    : item.category === "Motion"
      ? "motion effect"
      : item.block
        ? "application block"
        : "component"

export function socialTitle(meta: PageMeta) {
  return meta.item?.title ?? meta.guide?.title ?? meta.crumbs.at(-1)?.name ?? SITE_NAME
}

export function socialImage(meta?: PageMeta) {
  const home = !meta || meta.kind === "home"
  const path = home ? "/og.png" : `/og${meta.path}.png`
  const alt = home
    ? "Sodium UI components for humans and agents"
    : `${socialTitle(meta)} · Sodium · React 19 and Solid 2`
  return { path, url: absoluteUrl(path), alt }
}

const WEBSITE_ID = `${SITE_ORIGIN}/#website`
const SOFTWARE_ID = `${SITE_ORIGIN}/#software`
const sourceCode = {
  codeRepository: REPOSITORY,
  sameAs: [REPOSITORY],
  license: LICENSE,
  programmingLanguage: ["TypeScript", "CSS"],
  runtimePlatform: ["React 19", "Solid 2"],
  isAccessibleForFree: true,
}

export function structuredData(meta: PageMeta, dateModified?: string) {
  const url = absoluteUrl(meta.path)
  const graph: Record<string, unknown>[] = []
  const breadcrumb = meta.crumbs.length
    ? {
        "@type": "BreadcrumbList",
        "@id": `${url}#breadcrumb`,
        itemListElement: meta.crumbs.map((c, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: c.name,
          item: absoluteUrl(c.path),
        })),
      }
    : undefined
  const webPage = (type: string | string[], extra: Record<string, unknown> = {}) => ({
    "@type": type,
    "@id": url,
    url,
    name: meta.title,
    description: meta.description,
    image: socialImage(meta).url,
    inLanguage: "en",
    isPartOf: { "@id": WEBSITE_ID },
    ...(dateModified ? { dateModified } : {}),
    ...(breadcrumb ? { breadcrumb: { "@id": breadcrumb["@id"] } } : {}),
    ...extra,
  })
  const itemList = (items: RegistryItem[]) => ({
    "@type": "ItemList",
    numberOfItems: items.length,
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.title,
      url: absoluteUrl(itemHref(item)),
    })),
  })

  switch (meta.kind) {
    case "home":
      graph.push(
        {
          "@type": "WebSite",
          "@id": WEBSITE_ID,
          url: absoluteUrl("/"),
          name: SITE_NAME,
          description: SITE_DESCRIPTION,
          inLanguage: "en",
          sameAs: [REPOSITORY],
        },
        {
          "@type": "SoftwareSourceCode",
          "@id": SOFTWARE_ID,
          name: SITE_NAME,
          description: SITE_DESCRIPTION,
          url: absoluteUrl("/"),
          ...sourceCode,
        },
        webPage(["WebPage", "FAQPage"], {
          about: { "@id": SOFTWARE_ID },
          mainEntity: FAQ.map((q) => ({
            "@type": "Question",
            name: q.question,
            acceptedAnswer: { "@type": "Answer", text: q.answer },
          })),
        }),
      )
      break
    case "components":
      graph.push(webPage("CollectionPage", { mainEntity: itemList(CATALOG_COMPONENTS) }))
      break
    case "blocks":
      graph.push(webPage("CollectionPage", { mainEntity: itemList(orderedBlocks) }))
      break
    case "primitives":
      graph.push(webPage("CollectionPage", { mainEntity: itemList(PRIMITIVES) }))
      break
    case "templates":
      graph.push(webPage("CollectionPage", { mainEntity: itemList(TEMPLATES) }))
      break
    case "recipes":
      graph.push(
        webPage("CollectionPage", {
          mainEntity: {
            "@type": "ItemList",
            numberOfItems: recipes.length,
            itemListElement: recipes.map((entry, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: entry.title,
              url: absoluteUrl(recipeHref(entry)),
            })),
          },
        }),
      )
      break
    case "recipe":
      graph.push(
        webPage("TechArticle", {
          headline: meta.recipe!.title,
          articleSection: meta.recipe!.group,
          hasPart: meta.recipe!.steps.map(([name, text], i) => ({
            "@type": "WebPageElement",
            "@id": url + "#step-" + (i + 1),
            name,
            text,
          })),
          isAccessibleForFree: true,
        }),
      )
      break
    case "starter":
      graph.push(
        webPage(["WebPage", "WebApplication"], {
          name: "Sodium project starter",
          applicationCategory: "DeveloperApplication",
          operatingSystem: "Any",
          isAccessibleForFree: true,
          about: { "@id": SOFTWARE_ID },
        }),
      )
      break
    case "guide":
      graph.push(
        webPage("TechArticle", {
          headline: meta.guide!.pageTitle,
          articleSection: meta.guide!.group,
          hasPart: meta.guide!.answers.map((item) => ({
            "@type": "Question",
            "@id": `${url}#${item.id}`,
            name: item.question,
            acceptedAnswer: { "@type": "Answer", text: item.answer },
          })),
          mentions: meta.guide!.related.map(([path, name]) => ({ "@type": "WebPage", name, url: absoluteUrl(path) })),
          about: { "@id": SOFTWARE_ID },
          author: { "@type": "Organization", name: SITE_NAME, url: absoluteUrl("/") },
        }),
      )
      break
    case "component":
    case "block":
    case "template":
      graph.push(webPage("WebPage", { mainEntity: { "@id": `${url}#source` } }), {
        "@type": "SoftwareSourceCode",
        "@id": `${url}#source`,
        name: `${meta.item!.title} (${SITE_NAME})`,
        description: meta.item!.description,
        url,
        isPartOf: { "@id": SOFTWARE_ID },
        keywords: [
          meta.item!.title,
          itemKind(meta.item!),
          meta.item!.block?.group ?? familyOf(meta.item!),
          "React",
          "Solid",
        ],
        ...(dateModified ? { dateModified } : {}),
        ...sourceCode,
      })
      break
    default:
      graph.push(webPage("WebPage"))
  }
  if (breadcrumb) graph.push(breadcrumb)
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replaceAll("<", "\\u003c")
}

function setAttr(selector: string, attr: string, value: string) {
  let el = document.head.querySelector(selector)
  if (!el) {
    const [, tag, key, name] = selector.match(/^(\w+)\[(\w+)="([^"]+)"\]$/)!
    el = document.head.appendChild(document.createElement(tag))
    el.setAttribute(key, name)
  }
  el.setAttribute(attr, value)
}

export function applyHead(meta: PageMeta | undefined) {
  const title = meta?.title ?? NOT_FOUND_TITLE
  const description = meta?.description ?? SITE_DESCRIPTION
  const url = meta ? absoluteUrl(meta.path) : SITE_ORIGIN + location.pathname
  const image = socialImage(meta)
  const schema = document.head.querySelector<HTMLScriptElement>('script[type="application/ld+json"][data-page]')
  if (!meta) schema?.remove()
  else if (schema?.dataset.page !== meta.path) {
    const script = schema ?? document.createElement("script")
    script.type = "application/ld+json"
    script.dataset.page = meta.path
    script.textContent = structuredData(meta)
    if (!schema) document.head.append(script)
  }
  document.title = title
  setAttr('meta[name="description"]', "content", description)
  setAttr('link[rel="canonical"]', "href", url)
  setAttr('meta[property="og:title"]', "content", title)
  setAttr('meta[property="og:description"]', "content", description)
  setAttr('meta[property="og:url"]', "content", url)
  setAttr('meta[property="og:image"]', "content", image.url)
  setAttr('meta[property="og:image:alt"]', "content", image.alt)
  setAttr('meta[name="twitter:image"]', "content", image.url)
  setAttr('meta[name="twitter:image:alt"]', "content", image.alt)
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
