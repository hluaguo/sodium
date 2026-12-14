import type { Page, Response } from "playwright-core"
import { deepEqual } from "../util/json.ts"

const navigation = new WeakMap<Page, Response>()
const HTML_LIMIT = 2 * 1024 * 1024

export function trackDocument(page: Page) {
  page.on("response", (response) => {
    const request = response.request()
    if (
      request.isNavigationRequest() &&
      request.resourceType() === "document" &&
      response.frame() === page.mainFrame()
    ) {
      navigation.set(page, response)
    }
  })
}

async function original(
  response: Response | undefined,
  charset: string,
  decodedBytes: number,
): Promise<{ html?: string; unavailable?: string }> {
  if (!response) return { unavailable: "No recorded document response." }
  const headers = response.headers()
  if (!/^text\/html\b/i.test(headers["content-type"] ?? "")) return { unavailable: "Response is not HTML." }
  const limit = { unavailable: "Document exceeds the 2 MiB comparison limit." }
  if (decodedBytes > HTML_LIMIT || Number(headers["content-length"]) > HTML_LIMIT) return limit
  try {
    const body = await response.body()
    if (body.length > HTML_LIMIT) return limit
    return { html: new TextDecoder(charset).decode(body) }
  } catch {
    return { unavailable: "The browser did not retain a readable response body." }
  }
}

export async function inspectDocument(page: Page) {
  const response = navigation.get(page)
  const url = response?.url()
  const { charset, decodedBytes } = await page.evaluate(() => ({
    charset: document.characterSet,
    decodedBytes:
      (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.decodedBodySize ?? 0,
  }))
  const { html, unavailable } = await original(response, charset, decodedBytes)
  const { rendered, served, language, clientRoute } = await page.evaluate(
    ({ html, url }) => {
      const compact = (value?: string | null, limit = 280) => {
        const text = value?.trim().replace(/\s+/g, " ")
        return !text ? null : text.length > limit ? text.slice(0, limit - 1) + "…" : text
      }
      function resolve(value: string | null, base: string) {
        if (!value?.trim()) return null
        try {
          const link = new URL(value, base)
          if (!["http:", "https:"].includes(link.protocol)) return null
          link.username = ""
          link.password = ""
          return compact(link.href, 512)
        } catch {
          return null
        }
      }
      function metadata(root: ParentNode, source: string) {
        const base = resolve(root.querySelector("base[href]")?.getAttribute("href") ?? null, source) ?? source
        const titles = [...root.querySelectorAll("title")].filter(
          (el) => el.namespaceURI === "http://www.w3.org/1999/xhtml",
        )
        const metas = [...root.querySelectorAll("meta")].filter((el) => !el.closest("noscript"))
        const values = (name: string) =>
          metas
            .filter((el) => (el.getAttribute("name") || el.getAttribute("property"))?.toLowerCase() === name)
            .map((el) => el.content)
        const meta = (name: string) => compact(values(name)[0])
        const links = [...root.querySelectorAll("link")].filter((el) => !el.closest("noscript"))
        const rel = (name: string) => links.filter((el) => el.rel.toLowerCase().split(/\s+/).includes(name))
        const canonicals = rel("canonical")
        const canonical = resolve(canonicals[0]?.getAttribute("href") ?? null, base)
        const title = compact(titles[0]?.textContent)
        const description = meta("description")
        const robots = ["robots", "googlebot", "bingbot"].flatMap((agent) =>
          values(agent)
            .slice(0, 4)
            .map((value) => ({ agent, content: compact(value) })),
        )
        const types = new Set<string>()
        const collect = (data: unknown, depth = 0) => {
          if (depth > 12 || !data || typeof data !== "object") return
          if (Array.isArray(data)) {
            for (const node of data) collect(node, depth + 1)
            return
          }
          const entry = data as Record<string, unknown>
          const type = entry["@type"]
          for (const value of Array.isArray(type) ? type : [type]) {
            if (typeof value === "string" && types.size < 20) types.add(value.slice(0, 100))
          }
          collect(entry["@graph"], depth + 1)
        }
        const scripts = root.querySelectorAll('script[type="application/ld+json" i]')
        let invalid = 0
        for (const script of scripts) {
          try {
            collect(JSON.parse(script.textContent ?? ""))
          } catch {
            invalid++
          }
        }
        const headings = [...root.querySelectorAll("h1")].filter((el) => !el.closest("noscript"))
        const missing: string[] = []
        const duplicate: string[] = []
        for (const [key, value, count] of [
          ["title", title, titles.length],
          ["description", description, values("description").length],
          ["canonical", canonical, canonicals.length],
          ["h1", headings.length, headings.length],
        ] as const) {
          if (!value) missing.push(key)
          if (count > 1) duplicate.push(key)
        }
        return {
          title,
          description,
          canonical,
          robots,
          openGraph: {
            title: meta("og:title"),
            description: meta("og:description"),
            type: meta("og:type"),
            url: resolve(values("og:url")[0], base),
            image: resolve(values("og:image")[0], base),
          },
          card: meta("twitter:card"),
          markdown: rel("alternate")
            .filter((link) => link.type.toLowerCase() === "text/markdown")
            .slice(0, 5)
            .map((link) => resolve(link.getAttribute("href"), base)),
          jsonLd: { scripts: scripts.length, types: [...types], invalid },
          h1: { count: headings.length, examples: headings.slice(0, 3).map((el) => compact(el.textContent, 120)) },
          links: root.querySelectorAll("a[href]").length,
          ...(missing.length ? { missing } : {}),
          ...(duplicate.length ? { duplicate } : {}),
          ...(canonicals.length && !canonical ? { invalidCanonical: true } : {}),
        }
      }
      const rendered = metadata(document, location.href)
      let served: typeof rendered | undefined
      if (html !== undefined && url) {
        try {
          const template = document.createElement("template")
          template.innerHTML = html
          served = metadata(template.content, url)
        } catch {}
      }
      return {
        rendered,
        served,
        language: compact(document.documentElement.lang, 80),
        clientRoute: !!url && url.split("#")[0] !== location.href.split("#")[0],
      }
    },
    { html, url },
  )
  const changed =
    served && !clientRoute
      ? (Object.keys({ ...served, ...rendered }) as (keyof typeof rendered)[]).filter(
          (key) => !deepEqual(served[key], rendered[key]),
        )
      : undefined
  return {
    response: response
      ? { url, status: response.status(), xRobotsTag: response.headers()["x-robots-tag"] ?? null }
      : null,
    language,
    rendered,
    ...(clientRoute ? { clientRoute: true } : {}),
    ...(served
      ? { served, changed }
      : { unavailable: unavailable ?? "Could not parse the original HTML in this document." }),
  }
}
