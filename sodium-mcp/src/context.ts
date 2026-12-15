import { readFileSync } from "node:fs"
import { Session } from "./browser/session.ts"
import { RegistryClient } from "./registry/client.ts"
import type { ToolContext } from "./tools/define.ts"

export const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as {
  version: string
}

export function createContext(): ToolContext {
  return { session: new Session(), registry: new RegistryClient() }
}
