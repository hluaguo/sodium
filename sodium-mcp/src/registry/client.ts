import { errorMessage, ToolError } from "../util/errors.ts"
import { decodeArchive } from "./source.ts"

export const FRAMEWORKS = ["solid", "react"] as const
export type Framework = (typeof FRAMEWORKS)[number]

export type RecipeRef = { slug: string; title: string; example: string }
export type Recipe = RecipeRef & {
  group: string
  summary: string
  parts: string[]
  keywords: string[]
  page: string
  docs: string
  tryIt: string
  steps: { title: string; body: string }[]
}

export const recipeRef = ({ slug, title, example }: Recipe): RecipeRef => ({ slug, title, example })

export type IndexItem = {
  name: string
  type: string
  title?: string
  description?: string
  meta?: {
    layer?: string | null
    category?: string
    group?: string
    keywords?: string[]
    requires?: string[]
    exampleDependencies?: string[]
    variants?: { name: string; title: string; dependencies?: string[] }[]
    resources?: { page: string | null; docs: string | null; preview?: string | null }
  }
}

export type AgentMeta = { actions?: string[]; reads?: string[]; note?: string }

export type BridgeContract = {
  instance?: string[]
  group?: { field: string; actions: string[] }
  composition: Record<string, string[]>
  conditional: string[]
  demo: { controls: Record<string, string[]>; steps: unknown[] }
}

type Snapshot = { revision: string; path: string; sha256: string }

export type RegistryItem = IndexItem & {
  recipes?: RecipeRef[]
  dependencies?: string[]
  registryDependencies?: string[]
  files?: { path: string; type?: string; target?: string; content?: string }[]
  meta?: {
    snapshot?: Snapshot
    hashes?: Record<string, string>
    uiSdk?: { module: string; docs: string }[]
    usage?: string
    demos?: { example: string[]; variants: Record<string, string[]> }
    contract?: BridgeContract
    framework?: string
    agent?: AgentMeta
    block?: { group?: string; features?: string[]; steps?: unknown[] }
  }
}

export type LibraryItem = { id: string; name: string; group: string; title: string; pairedWith?: string }

const CACHE_MS = 10 * 60 * 1000
const TIMEOUT_MS = 10000

export const registryUrl = () => (process.env.SODIUM_REGISTRY_URL ?? "https://sodium-ui.dev").replace(/\/+$/, "")

export class RegistryClient {
  readonly baseUrl: string
  #cache = new Map<string, { at: number; value: Promise<unknown> }>()

  constructor(baseUrl = registryUrl()) {
    this.baseUrl = baseUrl.replace(/\/+$/, "")
  }

  itemUrl(framework: Framework, name: string) {
    return `${this.baseUrl}/r/${framework}/${encodeURIComponent(name)}.json`
  }

  resources(framework: Framework, item: RegistryItem) {
    const paths = item.meta?.resources
    if (paths)
      return {
        page: paths.page ? this.baseUrl + paths.page : null,
        docs: paths.docs ? this.baseUrl + paths.docs : null,
        ...(paths.preview ? { preview: this.baseUrl + paths.preview } : {}),
      }
    if (item.type !== "registry:ui") return { page: null, docs: null }
    const layer = item.meta?.layer
    const group =
      layer === "template" ? "templates" : layer === "block" || (!layer && item.meta?.block) ? "blocks" : "components"
    const name = encodeURIComponent(item.name)
    return { page: `${this.baseUrl}/${group}/${name}`, docs: `${this.baseUrl}/r/${framework}/${name}.md` }
  }

  async catalog(framework: Framework) {
    const index = await this.#get<{ items?: IndexItem[]; recipes?: Recipe[] }>(
      `${this.baseUrl}/r/${framework}/index.json`,
    )
    if (!Array.isArray(index.items)) throw new ToolError(`The registry index for ${framework} has no items.`)
    return { items: index.items, recipes: Array.isArray(index.recipes) ? index.recipes : [] }
  }

  async library() {
    const { items } = await this.#get<{ items?: LibraryItem[] }>(`${this.baseUrl}/library.json`)
    if (!Array.isArray(items)) throw new ToolError("The library index has no items.")
    return items
  }

  async index(framework: Framework): Promise<IndexItem[]> {
    return (await this.catalog(framework)).items
  }

  async item(framework: Framework, name: string): Promise<RegistryItem | null> {
    const { items, recipes } = await this.catalog(framework)
    if (!items.some((item) => item.name === name)) return null
    const item = await this.#get<RegistryItem>(this.itemUrl(framework, name))
    const related = recipes.filter((recipe) => recipe.parts.includes(name))
    return related.length ? { ...item, recipes: related.map(recipeRef) } : item
  }

  async portableItem(name: string): Promise<RegistryItem | null> {
    const item = await this.#get<RegistryItem>(this.itemUrl("react", name))
    return item.meta?.layer === "primitive" && item.type === "registry:lib" && !item.dependencies?.length ? item : null
  }

  archive(framework: Framework, snapshot: Snapshot) {
    if (
      !/^[a-f0-9]{64}$/.test(snapshot.revision) ||
      snapshot.path !== `/r/snapshots/${framework}-${snapshot.revision}.json.gzip`
    )
      throw new ToolError("Unexpected registry snapshot path.")
    return this.#get(this.baseUrl + snapshot.path, (response) =>
      decodeArchive(response, framework, snapshot.sha256, snapshot.revision),
    )
  }

  #get<T = unknown>(url: string, decode?: (response: Response) => Promise<T>): Promise<T> {
    const cached = this.#cache.get(url)
    if (cached && Date.now() - cached.at < CACHE_MS) return cached.value as Promise<T>
    for (const [key, entry] of this.#cache) if (Date.now() - entry.at >= CACHE_MS) this.#cache.delete(key)
    const value = (async () => {
      let response: Response
      try {
        response = await fetch(url, {
          signal: AbortSignal.timeout(TIMEOUT_MS),
          headers: { accept: decode ? "application/octet-stream" : "application/json" },
        })
      } catch (error) {
        throw new ToolError(`Could not reach the Sodium registry at ${url}: ${errorMessage(error)}`)
      }
      if (!response.ok) throw new ToolError(`The Sodium registry returned ${response.status} for ${url}.`)
      return decode ? decode(response) : (response.json() as Promise<T>)
    })()
    this.#cache.set(url, { at: Date.now(), value })
    value.catch(() => this.#cache.delete(url))
    return value
  }
}
