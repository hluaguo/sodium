import { createEffect, createSignal } from "solid-js"
import { currentPath } from "./redirects"
import { path } from "../router"

const KEY = "sodium:recent"
const LIMIT = 6

function read(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]")
    return Array.isArray(value)
      ? [...new Set(value.filter((v): v is string => typeof v === "string").map(currentPath))].slice(0, LIMIT)
      : []
  } catch {
    return []
  }
}

const [recent, setRecent] = createSignal<string[]>(read())

function trackRecentPages(isKnown: (href: string) => boolean) {
  createEffect(
    () => {
      const href = path().replace(/\/$/, "") || "/"
      return isKnown(href) ? href : undefined
    },
    (href) => {
      if (!href) return
      const next = setRecent((pages) => [href, ...pages.filter((h) => h !== href)].slice(0, LIMIT))
      try {
        localStorage.setItem(KEY, JSON.stringify(next))
      } catch {}
    },
  )
}

export { recent, trackRecentPages }
