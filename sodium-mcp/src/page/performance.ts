import type { Page } from "playwright-core"

export function inspectPerformance(page: Page) {
  return page.evaluate(() => {
    const types = ["document", "script", "style", "font", "image", "media", "data", "other"] as const
    type Kind = (typeof types)[number]
    const empty = () => ({ count: 0, transferBytes: 0, encodedBytes: 0, decodedBytes: 0, unknownSize: 0 })
    const total = empty()
    const groups = new Map<Kind, ReturnType<typeof empty>>()
    function measure(counts: ReturnType<typeof empty>, entry: PerformanceResourceTiming) {
      counts.count++
      counts.transferBytes += entry.transferSize
      counts.encodedBytes += entry.encodedBodySize
      counts.decodedBytes += entry.decodedBodySize
      if (!entry.transferSize && !entry.encodedBodySize && !entry.decodedBodySize) counts.unknownSize++
    }
    function kind(entry: PerformanceResourceTiming, path: string): Kind {
      if (entry.entryType === "navigation") return "document"
      if (/\.[mc]?js$/i.test(path) || entry.initiatorType === "script") return "script"
      if (/\.css$/i.test(path)) return "style"
      if (/\.(?:woff2?|ttf|otf)$/i.test(path)) return "font"
      if (/\.(?:svg|avif|webp|jpe?g|png|ico|gif)$/i.test(path) || ["image", "img"].includes(entry.initiatorType))
        return "image"
      if (/\.(?:wav|mp[34]|ogg|webm|mov)$/i.test(path) || ["video", "audio"].includes(entry.initiatorType))
        return "media"
      if (["fetch", "xmlhttprequest"].includes(entry.initiatorType)) return "data"
      return "other"
    }
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined
    const entries = performance.getEntriesByType("resource") as PerformanceResourceTiming[]
    if (nav) entries.unshift(nav)
    const assets = entries.flatMap((entry) => {
      let url: URL
      try {
        url = new URL(entry.name, document.baseURI)
      } catch {
        return []
      }
      if (!["http:", "https:"].includes(url.protocol)) return []
      const type = kind(entry, url.pathname)
      const group = groups.get(type) ?? empty()
      groups.set(type, group)
      measure(total, entry)
      measure(group, entry)
      const path = (url.origin === location.origin ? "" : url.origin) + url.pathname
      return [
        {
          type,
          path: path.length > 180 ? path.slice(0, 80) + "…" + path.slice(-96) : path,
          transferBytes: entry.transferSize,
          encodedBytes: entry.encodedBodySize,
          decodedBytes: entry.decodedBodySize,
          durationMs: Math.round(entry.duration),
        },
      ]
    })
    const firstContentfulPaint = performance.getEntriesByName("first-contentful-paint", "paint")[0]
    const ms = (value?: number) => (value ? Math.round(value) : null)
    return {
      navigation: nav
        ? {
            type: nav.type,
            responseStartMs: ms(nav.responseStart),
            domContentLoadedMs: ms(nav.domContentLoadedEventEnd),
            loadMs: ms(nav.loadEventEnd),
            firstContentfulPaintMs: ms(firstContentfulPaint?.startTime),
          }
        : null,
      total,
      byType: Object.fromEntries(types.filter((type) => groups.has(type)).map((type) => [type, groups.get(type)])),
      largest: assets
        .filter((asset) => asset.decodedBytes > 0)
        .sort((a, b) => b.decodedBytes - a.decodedBytes)
        .slice(0, 5),
      documentElements: document.getElementsByTagName("*").length,
      sampledAtMs: Math.round(performance.now()),
    }
  })
}
