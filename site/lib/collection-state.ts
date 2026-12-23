import { createEffect, createSignal, onSettled } from "solid-js"
import { usePageCommands } from "./commands"
import { useFilterInput, viewCommand } from "./filter-input"

type View = "live" | "index"

function useCollectionState(options: {
  groups: readonly string[]
  noun: string
  onFilterChange: (mutate: () => boolean) => boolean
}) {
  const page = location.pathname
  const read = () => {
    const params = new URLSearchParams(location.search)
    const group = params.get("group")
    return {
      group: group && options.groups.includes(group) ? group : "All",
      query: params.get("q") ?? "",
      view: (params.get("view") === "index" ? "index" : "live") as View,
    }
  }
  const start = read()
  const [group, updateGroup] = createSignal(start.group)
  const [query, updateQuery] = createSignal(start.query)
  const [view, setView] = createSignal<View>(start.view)

  const setGroup = (value: string) =>
    options.onFilterChange(() => {
      if (group() === value) return false
      updateGroup(value)
      return true
    })
  const setQuery = (value: string) =>
    options.onFilterChange(() => {
      if (query() === value) return false
      updateQuery(value)
      return true
    })

  onSettled(() => {
    const sync = () => {
      if (location.pathname !== page) return
      const next = read()
      options.onFilterChange(() => {
        const changed = next.group !== group() || next.query !== query() || next.view !== view()
        updateGroup(next.group)
        updateQuery(next.query)
        setView(next.view)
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

  usePageCommands(() => [viewCommand(view(), setView)])

  return {
    group,
    setGroup,
    query,
    setQuery,
    view,
    setView,
    search: useFilterInput({ noun: options.noun, query, setQuery }),
  }
}

export { useCollectionState }
