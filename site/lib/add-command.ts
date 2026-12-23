import { getItem } from "./catalog.ts"
import { framePages } from "./frame-data.ts"

const addName = (name: string) =>
  framePages.some((frame) => frame.id === name) ? `${getItem(name)!.layer}:${name}` : name

export const addCommand = (names: string[], framework?: string, tokens?: string) =>
  [
    "npx sodium-mcp add",
    ...names.map(addName),
    ...(framework ? ["--framework", framework] : []),
    ...(tokens ? ["--tokens", tokens] : []),
  ].join(" ")
