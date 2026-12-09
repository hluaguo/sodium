import { createEffect, createSignal } from "solid-js"
import { path } from "../router"

/** The last few docs pages this browser opened, newest first, for the palette. */
const KEY = "sodium:recent"
const LIMIT = 6

function read(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]")
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string").slice(0, LIMIT) : []
  } catch {
    return []
  }
}

const [recent, setRecent] = createSignal<string[]>(read())

/** Remembers every detail page as it opens. Call once from the app shell. */
function trackRecentPages(isKnown: (href: string) => boolean) {
  createEffect(
    () => path().replace(/\/$/, "") || "/",
    (href) => {
      if (!isKnown(href)) return
      const next = [href, ...recent().filter((h) => h !== href)].slice(0, LIMIT)
      setRecent(next)
      try {
        localStorage.setItem(KEY, JSON.stringify(next))
      } catch {
        // Blocked storage: history lasts for this visit.
      }
    },
  )
}

export { recent, trackRecentPages }
