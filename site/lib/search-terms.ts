import { aliasesFor } from "../../sodium/registry/keywords.ts"
import { variantsFor } from "../../sodium/registry/variants.ts"
import { registry, type RegistryItem } from "./catalog.ts"

const termsByName = new Map(
  registry.map((item) => [
    item.name,
    [
      item.name,
      item.category,
      item.layer ?? "",
      ...aliasesFor(item.name),
      ...(item.features ?? []),
      ...variantsFor(item.name).flatMap((variant) => [variant.name, variant.title]),
    ],
  ]),
)

export function searchTerms(item: RegistryItem) {
  return termsByName.get(item.name) ?? []
}
