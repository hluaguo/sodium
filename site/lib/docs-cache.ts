import type { JSX } from "@solidjs/web"
import type { Framework } from "@registry/registry"
import docsIndex from "virtual:sodium-docs"

export type FrameworkDocs = {
  usage: { code: string; html: string } | null
  example: { code: string; html: string } | null
  files: { target: string; lang: string; code: string; html: string }[]
}
export type DocsData = Record<Framework, FrameworkDocs>
export type ExampleComponent = () => JSX.Element

const exampleModules = import.meta.glob<{ Example: ExampleComponent }>("../../registry/solid/examples/*.tsx")
const exampleLoaders: Record<string, () => Promise<{ Example: ExampleComponent }>> = Object.fromEntries(
  Object.entries(exampleModules).map(([path, load]) => [path.split("/").pop()!.replace(".tsx", ""), load]),
)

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

/** Warms docs & example chunks on pointer/focus intent so clicks resolve instantaneously. */
export function prefetchComponent(name: string) {
  void loadDocs(name)
  void loadExample(name)
}
