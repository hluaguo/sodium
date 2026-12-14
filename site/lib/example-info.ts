import { variantsFor } from "../../sodium/registry/variants.ts"
import { getItem } from "./catalog"

export function exampleInfo(id: string) {
  const [name, variant, extra] = id.split("/")
  const item = getItem(name)
  if (item?.type !== "registry:ui" || extra !== undefined) return
  if (variant === undefined) return { id, item, title: item.title }
  const option = variantsFor(name).find((entry) => entry.name === variant)
  if (option) return { id, item, variant, title: item.title + " · " + option.title }
}
