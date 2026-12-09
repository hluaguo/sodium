import { createSignal } from "solid-js"
import { prefersReducedMotion } from "./lib/motion"

/** A tiny client router: the docs need paths, not a framework. */
const [path, setPath] = createSignal(location.pathname)

function scrollToHash(hash: string, behavior: ScrollBehavior = "instant") {
  if (!hash) return
  let id: string
  try {
    id = decodeURIComponent(hash.slice(1))
  } catch {
    return
  }
  document.getElementById(id)?.scrollIntoView({ behavior })
}

function applyPath(next: string, resetScroll: boolean, hash = "") {
  setPath(next)
  if (resetScroll) window.scrollTo({ top: 0, left: 0, behavior: "instant" })
  if (hash) {
    // The destination pane must be mounted before resolving its anchor.
    requestAnimationFrame(() => {
      if (location.pathname === next && location.hash === hash) scrollToHash(hash)
    })
  }
}

function navigate(to: string) {
  const url = new URL(to, location.href)
  if (url.pathname === location.pathname) {
    if (url.hash) {
      const oldURL = location.href
      history.pushState(null, "", url)
      window.dispatchEvent(new HashChangeEvent("hashchange", { oldURL, newURL: url.href }))
      scrollToHash(url.hash, prefersReducedMotion() ? "instant" : "smooth")
    }
    return
  }
  history.pushState(null, "", url)
  applyPath(url.pathname, true, url.hash)
}

window.addEventListener("popstate", () => applyPath(location.pathname, false, location.hash))

document.addEventListener("click", (event) => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
    return
  const link = (event.target as Element | null)?.closest?.("a")
  if (!link || link.target || link.hasAttribute("download")) return
  const url = new URL(link.href, location.href)
  if (url.origin !== location.origin) return
  // Files for agents and brand downloads (/r/*.json, /llms.txt, /brand/*.svg) open as files.
  if (/\.(json|md|txt|svg)$/.test(url.pathname)) return
  if (url.pathname === location.pathname && url.hash && !link.getAttribute("href")?.startsWith("/")) return
  event.preventDefault()
  navigate(url.pathname + url.search + url.hash)
})

export { navigate, path }
