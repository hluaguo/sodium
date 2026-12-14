import { foundation } from "./definitions/foundation.ts"
import { controls } from "./definitions/controls.ts"
import { showcases } from "./definitions/showcases.ts"
import { FRAMEWORK_INFO, type RegistryItem, type RegistryFile, type Framework } from "./contracts.ts"
import { validateGroups } from "./groups.ts"
import { createCatalog } from "./graph.ts"

export * from "./contracts.ts"
export const registry = [...foundation, ...controls, ...showcases]
validateGroups(registry)
export { groupOf } from "./groups.ts"
export const {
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
} = createCatalog(registry)

export function filesFor(item: RegistryItem, framework: Framework): RegistryFile[] {
  return [...(item.implementations?.[framework] ?? []), ...item.sharedFiles]
}

export function dependenciesFor(item: RegistryItem, framework: Framework) {
  return item.type === "registry:ui"
    ? [...FRAMEWORK_INFO[framework].dependencies, ...item.dependencies]
    : item.dependencies
}
