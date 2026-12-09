import { createEffect, createMemo, createSignal } from "solid-js"
import { isSiteShortcut } from "./keys"

/**
 * What you can do on the current page, published by the page itself. The ⌘K
 * palette lists these first, with their keys, and the same keys run them
 * from anywhere on the page outside a live demo.
 */
type PageCommand = {
  id: string
  label: string
  detail: string
  /** A single unmodified key, like "]" or "c". */
  key?: string
  keywords?: string[]
  run: () => void
}

const [sources, setSources] = createSignal<ReadonlyMap<symbol, PageCommand[]>>(new Map())

const pageCommands = createMemo(() => [...sources().values()].flat())

/** Publishes commands for as long as the calling component is mounted. */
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

/** Runs the page command bound to an unmodified key press. */
function runPageShortcut(event: KeyboardEvent) {
  if (event.metaKey || event.ctrlKey || event.altKey || !isSiteShortcut(event)) return false
  const command = pageCommands().find((c) => c.key === event.key)
  if (!command) return false
  event.preventDefault()
  command.run()
  return true
}

export { pageCommands, runPageShortcut, usePageCommands, type PageCommand }
