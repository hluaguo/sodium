/**
 * Reads Sodium's public registry: shadcn-format JSON at <base>/r/<framework>/<name>.json, with an index
 * per framework. Installing is left to the shadcn CLI or MCP; this client exists so agents can see what
 * each component's agent bridge offers and check a running page against it.
 */
import { errorMessage, ToolError } from "../util/errors.ts"

export const FRAMEWORKS = ["solid", "react"] as const
export type Framework = (typeof FRAMEWORKS)[number]

export type IndexItem = {
  name: string
  type: string
  title?: string
  description?: string
  meta?: { layer?: string | null }
}

export type AgentMeta = { actions?: string[]; reads?: string[]; note?: string }

export type RegistryItem = IndexItem & {
  dependencies?: string[]
  registryDependencies?: string[]
  files?: { path: string; type?: string; target?: string }[]
  meta?: {
    framework?: string
    agent?: AgentMeta
    block?: { group?: string; features?: string[]; steps?: unknown[] }
  }
}

const CACHE_MS = 10 * 60 * 1000
const TIMEOUT_MS = 10000

export class RegistryClient {
  readonly baseUrl: string
  #cache = new Map<string, { at: number; value: Promise<unknown> }>()

  constructor(baseUrl = process.env.SODIUM_REGISTRY_URL ?? "https://sodium-ui.dev") {
    this.baseUrl = baseUrl.replace(/\/+$/, "")
  }

  itemUrl(framework: Framework, name: string) {
    return `${this.baseUrl}/r/${framework}/${encodeURIComponent(name)}.json`
  }

  docsUrl(framework: Framework, name: string) {
    return `${this.baseUrl}/r/${framework}/${encodeURIComponent(name)}.md`
  }

  pageUrl(item: RegistryItem) {
    if (item.type === "registry:style" || item.type === "registry:lib") return null
    return `${this.baseUrl}/${item.meta?.block ? "blocks" : "components"}/${encodeURIComponent(item.name)}`
  }

  async index(framework: Framework): Promise<IndexItem[]> {
    const index = (await this.#get(`${this.baseUrl}/r/${framework}/index.json`)) as { items?: IndexItem[] }
    if (!Array.isArray(index.items)) throw new ToolError(`The registry index for ${framework} has no items.`)
    return index.items
  }

  /** The item, or null when the registry has no item of that name. */
  async item(framework: Framework, name: string): Promise<RegistryItem | null> {
    const items = await this.index(framework)
    if (!items.some((item) => item.name === name)) return null
    return (await this.#get(this.itemUrl(framework, name))) as RegistryItem
  }

  #get(url: string): Promise<unknown> {
    const cached = this.#cache.get(url)
    if (cached && Date.now() - cached.at < CACHE_MS) return cached.value
    const value = (async () => {
      let response: Response
      try {
        response = await fetch(url, {
          signal: AbortSignal.timeout(TIMEOUT_MS),
          headers: { accept: "application/json" },
        })
      } catch (error) {
        throw new ToolError(`Could not reach the Sodium registry at ${url}: ${errorMessage(error)}`)
      }
      if (!response.ok) throw new ToolError(`The Sodium registry returned ${response.status} for ${url}.`)
      return response.json()
    })()
    this.#cache.set(url, { at: Date.now(), value })
    value.catch(() => this.#cache.delete(url))
    return value
  }
}
