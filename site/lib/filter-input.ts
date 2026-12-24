import { usePageCommands } from "./commands"

export function useFilterInput(props: { noun: string; query: () => string; setQuery: (value: string) => void }) {
  const inputs = new Set<HTMLInputElement>()
  const inView = (input: HTMLInputElement) => {
    const { x, y, width, height } = input.getBoundingClientRect()
    return document.elementFromPoint(x + width / 2, y + height / 2) === input
  }
  usePageCommands(() => [
    {
      id: "filter",
      label: `Filter ${props.noun}`,
      detail: "Narrow this list without leaving it",
      key: "/",
      keywords: ["filter", "find", "narrow"],
      run() {
        for (const input of inputs) if (!input.isConnected) inputs.delete(input)
        const all = [...inputs]
        const input = all.find(inView) ?? all.find((input) => input.checkVisibility({ visibilityProperty: true }))
        input?.focus()
        input?.select()
      },
    },
  ])
  return {
    get noun() {
      return props.noun
    },
    query: props.query,
    setQuery: props.setQuery,
    onFilterKeyDown: (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      event.preventDefault()
      if (props.query()) props.setQuery("")
      else (event.target as HTMLElement).blur()
    },
    filterRef: (el: HTMLInputElement) => {
      inputs.add(el)
    },
  }
}
export type FilterInput = ReturnType<typeof useFilterInput>

export const viewCommand = (view: "live" | "index", setView: (view: "live" | "index") => void) => ({
  id: "view",
  label: view === "live" ? "Show as list" : "Show live demos",
  detail: view === "live" ? "Names and descriptions in a compact list" : "Every item running in place",
  key: "v",
  keywords: ["view", "index", "list", "live", "grid"],
  run: () => setView(view === "live" ? "index" : "live"),
})
