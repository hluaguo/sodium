import { aliasesFor } from "../../sodium/registry/keywords.ts"
import { variantsFor } from "../../sodium/registry/variants.ts"
import { registry, getItem, type RegistryItem } from "./catalog.ts"
import { groups, groupOf } from "../../sodium/registry/groups.ts"

const itemsFor = (names: string[]) => names.map((name) => getItem(name)!)
const families = groups.component
const blockOrder = groups.block
export const COMPONENT_FAMILIES = Object.keys(families)
export const familyItems = (name: string) => itemsFor(families[name] ?? [])
export const CATALOG_COMPONENTS = COMPONENT_FAMILIES.flatMap(familyItems)
export const familyOf = groupOf

export const TEMPLATES = itemsFor(Object.values(groups.template).flat())
export const BLOCK_GROUPS = Object.keys(blockOrder)
export const blockItems = (name: string) => itemsFor(blockOrder[name] ?? [])
export const orderedBlocks = BLOCK_GROUPS.flatMap(blockItems)

const componentAliases: Record<string, string> = {
  "Motion & Presentation": "Scroll & interactive motion",
  "Agent execution & review": "Agent interaction",
  "Buttons & actions": "Actions & confirmation",
  Confirmation: "Actions & confirmation",
  Selection: "Choices & ranges",
  "Form inputs": "Form fields & editing",
  "Numbers & ranges": "Choices & ranges",
  Navigation: "Navigation & layout",
  "Status & progress": "Feedback & progress",
  Notifications: "Feedback & progress",
  "Agent interfaces": "Agent interaction",
}
const blockAliases: Record<string, string> = {
  "Motion & Presentation": "Media & design",
  "CRM & Sales": "Work & planning",
  Productivity: "Work & planning",
  "AI & Agents": "AI & developer tools",
  "Developer Tools": "AI & developer tools",
  "Data & Analytics": "Data & operations",
  Commerce: "Accounts & commerce",
  Learning: "Work & planning",
  Finance: "Data & operations",
  Administration: "Accounts & commerce",
  Travel: "Scheduling & travel",
  Media: "Media & design",
  Account: "Accounts & commerce",
  Portfolio: "Sites & content",
  Navigation: "Sites & content",
}
export function resolveCollectionGroup(value: string | null, noun: string, groups: readonly string[]) {
  const aliases = noun === "components" ? componentAliases : blockAliases
  const group = value && (groups.includes(value) ? value : aliases[value])
  return group && groups.includes(group) ? group : "All"
}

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

export const matchesCollection = (content: string, term: string) => {
  const normalize = (text: string) => text.toLowerCase().replace(/&/g, " and ").trim()
  const hay = normalize(content)
  return normalize(term)
    .split(/\s+/)
    .every((word) => hay.includes(word))
}

export { itemHref } from "./catalog.ts"

export const PRIMITIVE_GROUPS = Object.entries(groups.primitive).map(([title, names]) => ({
  title,
  items: itemsFor(names),
  id: `group-${title.toLowerCase().replace(/[^a-z]+/g, "-")}`,
}))
export const PRIMITIVES = PRIMITIVE_GROUPS.flatMap((group) => group.items)
export const LAYER_LABELS = [
  ["template", "Templates"],
  ["block", "Blocks"],
  ["component", "Components"],
  ["primitive", "Primitives"],
] as const
