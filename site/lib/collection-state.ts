import { createEffect, createSignal, onSettled } from "solid-js"
import { resolveCollectionGroup } from "./discovery"
import { usePageCommands } from "./commands"

type View = "live" | "index"

function useCollectionState(options: {
  groups?: readonly string[]
  noun: string
  onFilterChange?: (mutate: () => boolean) => boolean
}) {
  const page = location.pathname
  const params = new URLSearchParams(location.search)
  const readGroup = (params: URLSearchParams) =>
    options.groups ? resolveCollectionGroup(params.get("group"), options.noun, options.groups) : "All"
  const readView = (params: URLSearchParams) => (options.groups && params.get("view") === "index" ? "index" : "live")
  const [group, updateGroup] = createSignal(readGroup(params))
  const [query, updateQuery] = createSignal(params.get("q") ?? "")
  const [view, setView] = createSignal<View>(readView(params))

  const change = (mutate: () => boolean) => (options.onFilterChange ? options.onFilterChange(mutate) : mutate())
  const setGroup = (value: string) =>
    change(() => {
      if (group() === value) return false
      updateGroup(value)
      return true
    })
  const setQuery = (value: string) =>
    change(() => {
      if (query() === value) return false
      updateQuery(value)
      return true
    })

  onSettled(() => {
    const sync = () => {
      if (location.pathname !== page) return
      const params = new URLSearchParams(location.search)
      const nextGroup = readGroup(params)
      const nextQuery = params.get("q") ?? ""
      const nextView = readView(params)
      change(() => {
        const changed = nextGroup !== group() || nextQuery !== query() || nextView !== view()
        updateGroup(nextGroup)
        updateQuery(nextQuery)
        setView(nextView)
        return changed
      })
    }
    window.addEventListener("collectionnavigation", sync)
    window.addEventListener("popstate", sync)
    return () => {
      window.removeEventListener("collectionnavigation", sync)
      window.removeEventListener("popstate", sync)
    }
  })

  createEffect(
    () => [group(), query(), view()] as const,
    ([g, q, v]) => {
      if (location.pathname !== page) return
      const url = new URL(location.href)
      const set = (key: string, value: string, fallback: string) =>
        value && value !== fallback ? url.searchParams.set(key, value) : url.searchParams.delete(key)
      set("group", g, "All")
      set("q", q.trim(), "")
      set("view", v, "live")
      if (url.href !== location.href) history.replaceState(history.state, "", url)
    },
  )

  let input: HTMLInputElement | undefined
  const focusFilter = () => {
    input?.focus()
    input?.select()
  }

  usePageCommands(() => [
    {
      id: "filter",
      label: `Filter ${options.noun}`,
      detail: "Narrow this list without leaving it",
      key: "/",
      keywords: ["filter", "find", "narrow"],
      run: focusFilter,
    },
    ...(options.groups
      ? [
          {
            id: "view",
            label: view() === "live" ? "Show as list" : "Show live demos",
            detail: view() === "live" ? "Names and descriptions in a compact list" : "Every item running in place",
            key: "v",
            keywords: ["view", "index", "list", "live", "grid"],
            run: () => setView(view() === "live" ? "index" : "live"),
          },
        ]
      : []),
  ])

  const onFilterKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return
    event.preventDefault()
    if (query()) setQuery("")
    else input?.blur()
  }

  return {
    group,
    setGroup,
    query,
    setQuery,
    view,
    setView,
    search: {
      noun: options.noun,
      query,
      setQuery,
      onFilterKeyDown,
      filterRef: (el: HTMLInputElement) => {
        input = el
      },
    },
  }
}

export { useCollectionState }
