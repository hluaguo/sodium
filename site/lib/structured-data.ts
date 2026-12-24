import { itemHref, type RegistryItem } from "./catalog.ts"
import { REPOSITORY } from "./repository.ts"
import { FAQ } from "./faq.ts"
import { familyOf, orderedBlocks, CATALOG_COMPONENTS, MOTIONS, PRIMITIVES, TEMPLATES } from "./discovery.ts"
import { recipeHref, recipes } from "../../sodium/registry/recipes.ts"
import { works, workHref } from "../playground/works.ts"
import {
  absoluteUrl,
  ALTERNATE_NAMES,
  frameKind,
  itemKind,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_ORIGIN,
  socialImage,
  type PageMeta,
} from "./seo-meta.ts"

const LICENSE = "https://opensource.org/licenses/MIT"

export function structuredData(meta: PageMeta, dateModified?: string) {
  const WEBSITE_ID = `${SITE_ORIGIN}/#website`
  const SOFTWARE_ID = `${SITE_ORIGIN}/#software`
  const website = { "@type": "WebSite", "@id": WEBSITE_ID, name: SITE_NAME, alternateName: ALTERNATE_NAMES }
  const sourceCode = {
    codeRepository: REPOSITORY,
    sameAs: [REPOSITORY],
    license: LICENSE,
    programmingLanguage: ["TypeScript", "CSS"],
    runtimePlatform: ["React 19", "Solid 2"],
    isAccessibleForFree: true,
  }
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
    isPartOf: type === "CollectionPage" ? website : { "@id": WEBSITE_ID },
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
          ...website,
          url: absoluteUrl("/"),
          description: SITE_DESCRIPTION,
          inLanguage: "en",
          sameAs: [REPOSITORY],
        },
        {
          "@type": "SoftwareSourceCode",
          "@id": SOFTWARE_ID,
          name: SITE_NAME,
          alternateName: ALTERNATE_NAMES,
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
    case "library":
    case "frames":
      graph.push(webPage("CollectionPage", { isAccessibleForFree: true }))
      break
    case "components":
      graph.push(webPage("CollectionPage", { mainEntity: itemList(CATALOG_COMPONENTS) }))
      break
    case "blocks":
      graph.push(webPage("CollectionPage", { mainEntity: itemList(orderedBlocks) }))
      break
    case "motion":
      graph.push(webPage("CollectionPage", { mainEntity: itemList(MOTIONS) }))
      break
    case "primitives":
      graph.push(webPage("CollectionPage", { mainEntity: itemList(PRIMITIVES) }))
      break
    case "templates":
      graph.push(webPage("CollectionPage", { mainEntity: itemList(TEMPLATES) }))
      break
    case "playground":
      if (meta.work) {
        graph.push(webPage("WebPage", { isAccessibleForFree: true }))
        break
      }
      graph.push(
        webPage("CollectionPage", {
          mainEntity: {
            "@type": "ItemList",
            numberOfItems: works.length,
            itemListElement: works.map((work, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: work.title,
              url: absoluteUrl(workHref(work)),
            })),
          },
        }),
      )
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
    case "frame":
      graph.push(webPage("WebPage", { mainEntity: { "@id": `${url}#source` } }), {
        "@type": "SoftwareSourceCode",
        "@id": `${url}#source`,
        name: `${meta.frame!.name} (Sodium Frames)`,
        description: meta.frame!.description,
        url,
        isPartOf: { "@id": SOFTWARE_ID },
        keywords: [meta.frame!.name, frameKind(meta.frame!), "motion", "video"],
        ...(dateModified ? { dateModified } : {}),
        codeRepository: REPOSITORY,
        license: LICENSE,
        programmingLanguage: "TypeScript",
        isAccessibleForFree: true,
      })
      break
    case "primitive":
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
        keywords: [meta.item!.title, itemKind(meta.item!), familyOf(meta.item!), "React", "Solid"],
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
