import { getItem } from "./catalog.ts"
import { framePages } from "./frame-data.ts"

function addName(id: string) {
  const name = id.slice(id.indexOf(":") + 1)
  return getItem(name)?.layer && framePages.some((frame) => frame.id === name) ? id : name
}

export const addCommand = (ids: string[], framework?: string, tokens?: string) =>
  [
    "npx sodium-mcp add",
    ...ids.map(addName),
    ...(framework ? ["--framework", framework] : []),
    ...(tokens ? ["--tokens", tokens] : []),
  ].join(" ")
export const itemId = (name: string) => `${getItem(name)?.layer ?? "theme"}:${name}`
