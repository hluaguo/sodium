let base: string | undefined

export const servedAt = (path?: string) => { base = path }
export const to = (slug = "", query?: URLSearchParams | string) => {
  const search = String(query ?? "")
  return (base ?? "#/") + slug + (search ? "?" + search : "")
}
export const here = () => base === undefined ? location.hash : location.pathname + location.search
export const shareable = (href: string) =>
  base !== undefined ? location.origin + href : (location.protocol === "file:" ? "index.html" : location.href.split("#")[0]) + href
export function place() {
  const [path, search] = base === undefined ? location.hash.replace(/^#\/?/, "").split("?") : [location.pathname.slice(base.length), location.search]
  return { slug: path === "agents" ? "films" : path, query: new URLSearchParams(search) }
}
