import { createEffect, createMemo, createSignal } from "solid-js"
import { isSiteShortcut } from "./keys"

type PageCommand = {
  id: string
  label: string
  detail: string
  key?: string
  keywords?: string[]
  run: () => void
}

const [sources, setSources] = createSignal<ReadonlyMap<symbol, PageCommand[]>>(new Map())

const pageCommands = createMemo(() => [...sources().values()].flat())

function usePageCommands(commands: () => PageCommand[]) {
  const source = Symbol("page-commands")
  createEffect(commands, (list) => {
    setSources((previous) => new Map(previous).set(source, list))
    return () =>
      setSources((previous) => {
        const next = new Map(previous)
        next.delete(source)
        return next
      })
  })
}

function runPageShortcut(event: KeyboardEvent) {
  if (event.metaKey || event.ctrlKey || event.altKey || !isSiteShortcut(event)) return false
  const command = pageCommands().find((c) => c.key === event.key)
  if (!command) return false
  event.preventDefault()
  command.run()
  return true
}

export { pageCommands, runPageShortcut, usePageCommands, type PageCommand }
