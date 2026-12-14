import {
  FRAMEWORK_INFO,
  resourcesFor,
  TOKEN_SYSTEM_INFO,
  REGISTRY_LAYERS,
  type CatalogItem,
  type TokenSystem,
  type Framework,
} from "./contracts.ts"
export const registryUrl = (siteUrl: string, framework: Framework, name: string, ext: "json" | "md" = "json") =>
  `${siteUrl}/r/${framework}/${name}.${ext}`

export function createCatalog<T extends CatalogItem>(items: T[]) {
  const byName = new Map(items.map((item) => [item.name, item]))
  if (byName.size !== items.length) throw new Error("Duplicate registry names")
  const getItem = (name: string) => byName.get(name)
  const partsOf = (name: string) =>
    (getItem(name)?.registryDependencies ?? []).flatMap((key) => {
      const part = getItem(key)
      return part?.layer ? [part] : []
    })
  const usedBy = (name: string) => items.filter((item) => item.layer && item.registryDependencies.includes(name))
  const uiItems = items.filter((item) => item.type === "registry:ui")
  const showcaseItems = uiItems.filter((item) => item.showcase)
  const components = uiItems.filter((item) => item.layer === "component")
  const blocks = uiItems.filter((item) => item.layer === "block")
  const templates = uiItems.filter((item) => item.layer === "template")
  const chains = new Map<string, T[]>()
  function resolveDependencies(name: string, path: string[] = []): T[] {
    const cached = chains.get(name)
    if (cached) return cached
    const item = getItem(name)
    if (!item) throw new Error(`Unknown registry item: ${[...path, name].join(" -> ")}`)
    if (path.includes(name)) throw new Error(`Registry dependency cycle: ${[...path, name].join(" -> ")}`)
    const dependencies = item.registryDependencies.flatMap((dep) => {
      const chain = resolveDependencies(dep, [...path, name])
      const layer = getItem(dep)!.layer
      if (layer && (!item.layer || REGISTRY_LAYERS.indexOf(layer) > REGISTRY_LAYERS.indexOf(item.layer)))
        throw new Error(`${name} depends on a higher layer: ${dep}`)
      return chain
    })
    const result = [...new Set([...dependencies, item])]
    chains.set(name, result)
    return result
  }
  for (const item of items) resolveDependencies(item.name)
  function installItems(name: string, tokenSystem: TokenSystem = "css", extra: string[] = []) {
    const ordered = [...new Set([...extra, name].flatMap((key) => resolveDependencies(key)))]
    return ordered.map((item) => (item.name === "theme" ? getItem(TOKEN_SYSTEM_INFO[tokenSystem].themeItem)! : item))
  }
  function installPrompt(
    name: string,
    siteUrl: string,
    framework: Framework,
    tokenSystem: TokenSystem = "css",
    extra: string[] = [],
    example?: string,
  ): string {
    const item = getItem(name)
    if (!item) throw new Error(`Unknown registry item: ${name}`)
    const info = FRAMEWORK_INFO[framework]
    const { docs } = resourcesFor(item, framework)
    return [
      `Add Sodium ${item.title} to this ${info.label} project.`,
      docs
        ? item.layer === "primitive"
          ? `Read ${siteUrl}${docs} for the TypeScript example and dependencies. See ${siteUrl}/llms.txt for project setup if needed.`
          : `Read ${siteUrl}/llms.txt for shared setup and ${info.label} rules, then ${siteUrl}${docs} for its API and examples.`
        : `Use the target paths and npm dependencies in the registry JSON. See ${siteUrl}/llms.txt for project setup.`,
      ...(example ? [`Use the “${example}” example from the Markdown, including its additional dependencies.`] : []),
      "Install these registry items in order:",
      ...installItems(name, tokenSystem, extra).map((dep) => `- ${registryUrl(siteUrl, framework, dep.name)}`),
      "Write each file to its target path; preserve existing files unless I ask you to replace them.",
    ].join("\n")
  }

  return {
    getItem,
    partsOf,
    usedBy,
    uiItems,
    showcaseItems,
    components,
    blocks,
    templates,
    resolveDependencies,
    installItems,
    installPrompt,
  }
}
