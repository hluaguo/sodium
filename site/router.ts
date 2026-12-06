import { createSignal } from "solid-js"
import { withViewTransition } from "./lib/motion"

/** A tiny client router: the docs need paths, not a framework. */
const [path, setPath] = createSignal(location.pathname)

function navigate(to: string) {
  const url = new URL(to, location.href)
  if (url.pathname === location.pathname && url.hash) {
    history.pushState(null, "", url)
    document.getElementById(url.hash.slice(1))?.scrollIntoView({ behavior: "smooth" })
    return
  }
  history.pushState(null, "", url)
  withViewTransition(() => {
    setPath(url.pathname)
    window.scrollTo({ top: 0 })
  })
}

window.addEventListener("popstate", () => withViewTransition(() => setPath(location.pathname)))

document.addEventListener("click", (event) => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  const link = (event.target as Element | null)?.closest?.("a")
  if (!link || link.target || link.hasAttribute("download")) return
  const url = new URL(link.href, location.href)
  if (url.origin !== location.origin) return
  // Files for agents (/r/*.json, /llms.txt) open as files.
  if (/\.(json|md|txt)$/.test(url.pathname)) return
  if (url.pathname === location.pathname && url.hash && !link.getAttribute("href")?.startsWith("/")) return
  event.preventDefault()
  navigate(url.pathname + url.hash)
})

export { navigate, path }
