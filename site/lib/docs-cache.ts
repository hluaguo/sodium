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

// Variants live at sodium/registry/solid/variants/<component>/<variant>.tsx.
const variantModules = import.meta.glob<{ Example: ExampleComponent }>("../../sodium/registry/solid/variants/*/*.tsx")
const variantLoaders = new Map<string, { name: string; load: () => Promise<{ Example: ExampleComponent }> }[]>()
for (const [path, load] of Object.entries(variantModules)) {
  const [component, file] = path.split("/").slice(-2)
  const list = variantLoaders.get(component) ?? []
  list.push({ name: file.replace(".tsx", ""), load })
  variantLoaders.set(component, list)
}

const docsCache = new Map<string, DocsData>()
const docsInFlight = new Map<string, Promise<DocsData>>()

export function getCachedDocs(name: string): DocsData | undefined {
  return docsCache.get(name)
}

export function loadDocs(name: string): Promise<DocsData | null> {
  const cached = docsCache.get(name)
  if (cached) return Promise.resolve(cached)
  const pending = docsInFlight.get(name)
  if (pending) return pending
  const loader = docsIndex[name] as (() => Promise<{ default: DocsData }>) | undefined
  if (!loader) return Promise.resolve(null)
  const promise = loader().then(
    (m) => {
      docsCache.set(name, m.default)
      docsInFlight.delete(name)
      return m.default
    },
    (error: unknown) => {
      // Forget the failure so the next attempt (a retry, a hover) asks again.
      docsInFlight.delete(name)
      throw error
    },
  )
  docsInFlight.set(name, promise)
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

// The live demos' modules: the playgrounds import the same files, so a warmed module mounts without a skeleton.
const exampleModules = import.meta.glob("../../sodium/registry/solid/examples/*.tsx")

/** Warms the demo, code and reference docs on pointer/focus intent so clicks resolve instantaneously. */
export function prefetchComponent(name: string) {
  // A failed warm-up is retried when the page itself asks.
  exampleModules[`../../sodium/registry/solid/examples/${name}.tsx`]?.().catch(() => {})
  loadDocs(name).catch(() => {})
}
