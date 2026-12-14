import { createCatalog } from "../../sodium/registry/graph.ts"
import { catalogData } from "./catalog-data.ts"

export { catalogData as registry }
export {
  FRAMEWORK_INFO,
  FRAMEWORKS,
  TOKEN_SYSTEM_INFO,
  TOKEN_SYSTEMS,
  usageFor,
  itemHref,
  resourcesFor,
  previewHref,
  type CatalogItem as RegistryItem,
  type Control,
  type Framework,
  type TokenSystem,
} from "../../sodium/registry/contracts.ts"
export const {
  getItem,
  partsOf,
  usedBy,
  uiItems,
  showcaseItems,
  components,
  blocks,
  templates,
  installItems,
  installPrompt,
} = createCatalog(catalogData)
