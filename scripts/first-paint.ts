import { createServer } from "vite"
import { SITE_ORIGIN } from "../site/lib/seo-meta.ts"

const location = new URL(SITE_ORIGIN)
const target = Object.assign(new EventTarget(), {
  documentElement: { dataset: {} },
  querySelector: () => null,
  querySelectorAll: () => [],
})
const browser = {
  window: target,
  document: target,
  location,
  history: {
    state: null,
    replaceState: (_state: unknown, _title: string, url: string) => (location.href = new URL(url, location).href),
  },
  localStorage: { getItem: () => null, setItem() {} },
  sessionStorage: { getItem: () => null, setItem() {} },
  matchMedia: () => Object.assign(new EventTarget(), { matches: false }),
  MutationObserver: class {
    observe() {}
  },
}

export async function loadFirstPaint() {
  for (const [name, value] of Object.entries(browser))
    Object.defineProperty(globalThis, name, { value, configurable: true, writable: true })
  const server = await createServer({
    mode: "production",
    appType: "custom",
    logLevel: "error",
    optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, ws: false, watch: null },
  })
  const { firstPaint } = (await server.ssrLoadModule("/site/first-paint.tsx")) as typeof import("../site/first-paint")
  return { firstPaint, close: () => server.close() }
}
