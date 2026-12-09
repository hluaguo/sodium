import { createEffect, createSignal } from "solid-js"
import { usePageCommands } from "./commands"

type View = "live" | "index"

/**
 * A catalog's group, filter text and view, kept in the address so Back from a
 * detail page, a reload or a shared link returns to the same narrowed list.
 */
function useCollectionState(options: { groups: readonly string[]; noun: string }) {
  const page = location.pathname
  const params = new URLSearchParams(location.search)
  const initialGroup = params.get("group")
  const [group, setGroup] = createSignal(initialGroup && options.groups.includes(initialGroup) ? initialGroup : "All")
  const [query, setQuery] = createSignal(params.get("q") ?? "")
  const [view, setView] = createSignal<View>(params.get("view") === "index" ? "index" : "live")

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
    {
      id: "view",
      label: view() === "live" ? "Show as index" : "Show live demos",
      detail: view() === "live" ? "Names and descriptions in a compact list" : "Every item running in place",
      key: "v",
      keywords: ["view", "index", "list", "live", "grid"],
      run: () => setView(view() === "live" ? "index" : "live"),
    },
  ])

  /** Escape clears the text, then leaves the field. */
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
    onFilterKeyDown,
    filterRef: (el: HTMLInputElement) => {
      input = el
    },
  }
}

export { useCollectionState }
