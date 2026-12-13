import type { Framework } from "./catalog.ts"
import type { RegistryItem } from "@registry/contracts"
import docsIndex from "virtual:sodium-docs"

export type FrameworkDocs = {
  usage: { code: string; html: string } | null
  example: { dependencies: string[]; code: string; html: string } | null
  variants: { dependencies: string[]; name: string; title: string; code: string; html: string }[]
  files: { target: string; lang: string; code: string; html: string }[]
}
export type ApiDocs = Pick<RegistryItem, "props" | "attributes" | "keyboard" | "agent">

export async function loadDocs(name: string, framework: Framework) {
  const mod = await docsIndex[framework + "/" + name]()
  return mod.default as FrameworkDocs
}
export async function loadApi(name: string) {
  const mod = await docsIndex["api/" + name]()
  return mod.default as ApiDocs
}
