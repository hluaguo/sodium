import {
  absoluteUrl,
  NOT_FOUND_TITLE,
  pageMeta,
  ROBOTS,
  SITE_DESCRIPTION,
  SITE_ORIGIN,
  socialImage,
  type PageMeta,
} from "./seo-meta.ts"

export { pageMeta, type PageMeta }

function setAttr(selector: string, attr: string, value: string) {
  let el = document.head.querySelector(selector)
  if (!el) {
    const [, tag, key, name] = selector.match(/^(\w+)\[(\w+)="([^"]+)"\]$/)!
    el = document.head.appendChild(document.createElement(tag))
    el.setAttribute(key, name)
  }
  if (el.getAttribute(attr) !== value) el.setAttribute(attr, value)
}

let headVersion = 0
let cachedStructuredData: ((meta: PageMeta) => string) | undefined
let loadingStructuredData: Promise<(meta: PageMeta) => string> | undefined

export function warmStructuredData() {
  if (cachedStructuredData) return
  loadingStructuredData ??= import("./structured-data.ts").then(({ structuredData }) => {
    cachedStructuredData = structuredData
    return structuredData
  })
  void loadingStructuredData.catch(() => {
    loadingStructuredData = undefined
  })
}

export function applyHead(meta: PageMeta | undefined) {
  const version = ++headVersion
  const title = meta?.title ?? NOT_FOUND_TITLE
  const description = meta?.description ?? SITE_DESCRIPTION
  const url = meta ? absoluteUrl(meta.path) : SITE_ORIGIN + location.pathname
  const image = socialImage(meta)
  const schema = document.head.querySelector<HTMLScriptElement>('script[type="application/ld+json"][data-page]')
  if (!meta) schema?.remove()
  else if (schema?.dataset.page !== meta.path) {
    const writeSchema = (structuredData: (meta: PageMeta) => string) => {
      const existing = document.head.querySelector<HTMLScriptElement>('script[type="application/ld+json"][data-page]')
      const script = existing ?? document.createElement("script")
      script.type = "application/ld+json"
      script.dataset.page = meta.path
      script.textContent = structuredData(meta)
      if (!existing) document.head.append(script)
    }
    if (cachedStructuredData) {
      writeSchema(cachedStructuredData)
    } else {
      warmStructuredData()
      void loadingStructuredData?.then((structuredData) => {
        if (version !== headVersion) return
        writeSchema(structuredData)
      })
    }
  }
  if (document.title !== title) document.title = title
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
  const desired = (meta?.markdown ?? []).filter((alternate) => alternate.href.endsWith(".md"))
  const current = [...document.head.querySelectorAll<HTMLLinkElement>('link[rel="alternate"][type="text/markdown"]')]
  if (
    current.length === desired.length &&
    current.every((link, i) => link.getAttribute("href") === desired[i]!.href && link.title === desired[i]!.title)
  )
    return
  for (const link of current) link.remove()
  for (const alternate of desired) {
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
