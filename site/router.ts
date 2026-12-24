import { createEffect, createSignal } from "solid-js"
import { prefersReducedMotion } from "./lib/motion"
import { currentLocation } from "./lib/redirects"

function readPath() {
  const url = currentLocation(new URL(location.href))
  if (url.href !== location.href) history.replaceState(history.state, "", url)
  return url.pathname
}

const [path, setPath] = createSignal(readPath())
const arrival = { back: false }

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

function applyPath(next: string, resetScroll: boolean) {
  const samePage = path() === next
  setPath(next)
  if (resetScroll) window.scrollTo({ top: 0, left: 0, behavior: "instant" })
  if (samePage) scrollToHash(location.hash)
}

export function RouteAnchor() {
  createEffect(path, (next) => {
    const { hash } = location
    if (!hash) return
    const frame = requestAnimationFrame(() => {
      if (location.pathname === next && location.hash === hash) scrollToHash(hash)
    })
    return () => cancelAnimationFrame(frame)
  })
  return null
}

function replacePath(to: string) {
  history.replaceState(history.state, "", to)
  setPath(location.pathname)
}

function navigate(to: string, back = false) {
  arrival.back = back
  const url = currentLocation(new URL(to, location.href))
  if (url.pathname === location.pathname) {
    const oldURL = location.href
    const queryChanged = url.search !== location.search
    if (url.href !== oldURL) history.pushState(null, "", url)
    if (queryChanged) {
      window.dispatchEvent(new Event("collectionnavigation"))
      if (!url.hash) window.scrollTo({ top: 0, left: 0, behavior: "instant" })
    }
    if (url.hash || (oldURL !== url.href && new URL(oldURL).hash)) {
      window.dispatchEvent(new HashChangeEvent("hashchange", { oldURL, newURL: url.href }))
      scrollToHash(url.hash, prefersReducedMotion() ? "instant" : "smooth")
    }
    return
  }
  history.pushState(null, "", url)
  applyPath(url.pathname, !back)
}

window.addEventListener("popstate", () => {
  arrival.back = true
  applyPath(readPath(), false)
})

document.addEventListener("click", (event) => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
    return
  const link = (event.target as Element | null)?.closest?.("a")
  if (!link || link.target || link.hasAttribute("download")) return
  const url = new URL(link.href, location.href)
  if (url.origin !== location.origin) return
  if (/\.(json|md|txt|svg)$/.test(url.pathname)) return
  if (url.pathname === location.pathname && url.hash && !link.getAttribute("href")?.startsWith("/")) return
  event.preventDefault()
  navigate(url.pathname + url.search + url.hash)
})

export { arrival, navigate, path, replacePath }
