import { createMemo, createSignal } from "solid-js"
import { loadSaved, saved, savedKey, savePiece } from "../../frames/kit/library/saved.ts"
import { addCommand } from "./add-command.ts"
import { getItem, itemHref } from "./catalog.ts"
import { framePages } from "./frame-data.ts"

const KEY = "sodium:component-bookmarks"
export type BasketItem = { id: string; name: string; title: string; href: string; frame: boolean }

function readNames() {
  try {
    const names: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]")
    if (Array.isArray(names)) return names.filter((name) => typeof name === "string" && !!getItem(name)?.layer)
  } catch {}
  return []
}

const [names, setNames] = createSignal<string[]>(readNames())
const [frames, setFrames] = createSignal([...saved])
document.addEventListener("frames:saved", () => setFrames([...saved]))
window.addEventListener("storage", ({ key }) => {
  if (key === KEY || key === null) setNames(readNames())
  if (key === savedKey || key === null) {
    loadSaved()
    setFrames([...saved])
  }
})

export const basket = createMemo<BasketItem[]>(() => [
  ...names().map((name) => {
    const item = getItem(name)!
    return { id: item.layer + ":" + name, name, title: item.title, href: itemHref(item), frame: false }
  }),
  ...frames().flatMap((name) => {
    const page = framePages.find((entry) => entry.id === name)
    return page ? [{ id: "frame:" + name, name, title: page.name, href: "/frames/" + name, frame: true }] : []
  }),
])
const ids = createMemo(() => new Set(basket().map((item) => item.id)))
export const pieces = (count: number) => `${count} ${count === 1 ? "piece" : "pieces"}`
export const inBasket = (id: string) => ids().has(id)

let source: DOMRect | undefined
export function takeSource() {
  const rect = source
  source = undefined
  return rect
}

export function toggleBasket(id: string, from?: Element | null) {
  source = inBasket(id) ? undefined : from?.getBoundingClientRect()
  const [layer, name] = id.split(":") as [string, string]
  if (layer === "frame") {
    savePiece(name)
    return
  }
  const next = names().includes(name) ? names().filter((entry) => entry !== name) : [...names(), name]
  setNames(next)
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {}
}

export function clearBasket() {
  for (const item of basket()) toggleBasket(item.id)
}

export function basketCommand(framework: string, tokens: string) {
  const items = basket()
  const flags = items.some((item) => !item.frame) ? [framework, tokens] : []
  return addCommand(
    items.map((item) => item.id),
    ...flags,
  )
}
