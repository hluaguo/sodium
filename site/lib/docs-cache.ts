import type { JSX } from "@solidjs/web"
import type { Framework } from "@registry/registry"
import docsIndex from "virtual:sodium-docs"

export type FrameworkDocs = {
  usage: { code: string; html: string } | null
  example: { code: string; html: string } | null
  variants: { name: string; title: string; code: string; html: string }[]
  files: { target: string; lang: string; code: string; html: string }[]
}
export type DocsData = Record<Framework, FrameworkDocs>
export type ExampleComponent = () => JSX.Element

const exampleModules = import.meta.glob<{ Example: ExampleComponent }>("../../registry/solid/examples/*.tsx")
const exampleLoaders: Record<string, () => Promise<{ Example: ExampleComponent }>> = Object.fromEntries(
  Object.entries(exampleModules).map(([path, load]) => [path.split("/").pop()!.replace(".tsx", ""), load]),
)

// Variants live at registry/solid/variants/<component>/<variant>.tsx.
const variantModules = import.meta.glob<{ Example: ExampleComponent }>("../../registry/solid/variants/*/*.tsx")
const variantLoaders = new Map<string, { name: string; load: () => Promise<{ Example: ExampleComponent }> }[]>()
for (const [path, load] of Object.entries(variantModules)) {
  const [component, file] = path.split("/").slice(-2)
  const list = variantLoaders.get(component) ?? []
  list.push({ name: file.replace(".tsx", ""), load })
  variantLoaders.set(component, list)
}

const docsCache = new Map<string, DocsData>()
const docsInFlight = new Map<string, Promise<DocsData>>()
const exampleCache = new Map<string, ExampleComponent>()
const exampleInFlight = new Map<string, Promise<ExampleComponent | null>>()

export function getCachedDocs(name: string): DocsData | undefined {
  return docsCache.get(name)
}

export function getCachedExample(name: string): ExampleComponent | undefined {
  return exampleCache.get(name)
}

export function loadDocs(name: string): Promise<DocsData | null> {
  const cached = docsCache.get(name)
  if (cached) return Promise.resolve(cached)
  const pending = docsInFlight.get(name)
  if (pending) return pending
  const loader = docsIndex[name] as (() => Promise<{ default: DocsData }>) | undefined
  if (!loader) return Promise.resolve(null)
  const promise = loader().then((m) => {
    docsCache.set(name, m.default)
    docsInFlight.delete(name)
    return m.default
  })
  docsInFlight.set(name, promise)
  return promise
}

export function loadExample(name: string): Promise<ExampleComponent | null> {
  const cached = exampleCache.get(name)
  if (cached) return Promise.resolve(cached)
  const pending = exampleInFlight.get(name)
  if (pending) return pending
  const loader = exampleLoaders[name]
  if (!loader) return Promise.resolve(null)
  const promise = loader().then((m) => {
    exampleCache.set(name, m.Example)
    exampleInFlight.delete(name)
    return m.Example
  })
  exampleInFlight.set(name, promise)
  return promise
}

export type VariantComponents = Record<string, ExampleComponent>
const variantCache = new Map<string, VariantComponents>()

export function getCachedVariants(name: string): VariantComponents | undefined {
  return variantCache.get(name)
}

/** Live Solid components for a component's variants, keyed by variant name. */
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

/** Warms docs & example chunks on pointer/focus intent so clicks resolve instantaneously. */
export function prefetchComponent(name: string) {
  void loadDocs(name)
  void loadExample(name)
}
