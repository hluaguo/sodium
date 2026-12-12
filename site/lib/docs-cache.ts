import type { JSX } from "@solidjs/web"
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
export type ExampleComponent = () => JSX.Element

const variantModules = import.meta.glob<{ Example: ExampleComponent }>("../../sodium/registry/solid/variants/*/*.tsx")
const variantLoaders = new Map<string, { name: string; load: () => Promise<{ Example: ExampleComponent }> }[]>()
for (const [path, load] of Object.entries(variantModules)) {
  const [component, file] = path.split("/").slice(-2)
  const list = variantLoaders.get(component) ?? []
  list.push({ name: file.replace(".tsx", ""), load })
  variantLoaders.set(component, list)
}

export async function loadDocs(name: string, framework: Framework) {
  const mod = await docsIndex[framework + "/" + name]()
  return mod.default as FrameworkDocs
}
export async function loadApi(name: string) {
  const mod = await docsIndex["api/" + name]()
  return mod.default as ApiDocs
}

export type VariantComponents = Record<string, ExampleComponent>
const variantCache = new Map<string, VariantComponents>()

export function getCachedVariants(name: string): VariantComponents | undefined {
  return variantCache.get(name)
}

export function loadVariants(name: string): Promise<VariantComponents> {
  const cached = variantCache.get(name)
  if (cached) return Promise.resolve(cached)
  const loaders = variantLoaders.get(name) ?? []
  return Promise.all(loaders.map(async (v) => [v.name, (await v.load()).Example] as const)).then((entries) => {
    const components = Object.fromEntries(entries)
    variantCache.set(name, components)
    return components
  })
}

const exampleModules = import.meta.glob("../../sodium/registry/solid/examples/*.tsx")

export function prefetchComponent(name: string) {
  exampleModules[`../../sodium/registry/solid/examples/${name}.tsx`]?.().catch(() => {})
}
