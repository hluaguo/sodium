import { readAppearance, withAppearance, type ThemeSettings } from "./theme-settings.ts"
import {
  FRAMEWORKS,
  TOKEN_SYSTEMS,
  getItem,
  starterHref,
  type Framework,
  type RegistryItem,
  type TokenSystem,
} from "./catalog.ts"
import { variantsFor } from "../../sodium/registry/variants.ts"

export const starterPresets = [
  { name: "Analytics", items: ["benchmark-report", "metric-explorer", "activity-heatmap"] },
  { name: "Data", items: ["data-explorer", "csv-import", "column-profile", "data-table/search"] },
  { name: "Events", items: ["conference-schedule", "meeting-planner", "calendar/unavailable", "availability-grid"] },
  { name: "Account", items: ["sign-in", "account-settings", "api-keys"] },
  { name: "Agent", items: ["agent-composer", "conversation", "execution-inspector"] },
  { name: "Portfolio", items: ["portfolio", "navbar/island", "work-grid"] },
  { name: "Motion", items: ["slat-reveal", "split-flap", "text-highlight", "mosaic-reveal"] },
]

export type StarterSettings = {
  framework: Framework
  tokens: TokenSystem
}

export type Starter = StarterSettings & {
  items: string[]
  show: string
  unavailable?: number
  appearance?: ThemeSettings
}

export type StarterExample = {
  id: string
  item: RegistryItem
  title: string
  variant?: string
}

export function starterExample(id: string): StarterExample | undefined {
  const [name, variant, extra] = id.split("/")
  const item = getItem(name)
  if (item?.type !== "registry:ui" || extra !== undefined) return
  if (variant === undefined) return { id, item, title: item.title }
  const option = variantsFor(name).find((entry) => entry.name === variant)
  if (option) return { id, item, variant, title: item.title + " · " + option.title }
}

export function readStarter(search: string, fallback: StarterSettings): Starter {
  const params = new URLSearchParams(search)
  const names = params.get("items")?.split(",") ?? starterPresets[0].items
  const requested = [...new Set(names.filter(Boolean))]
  const items = requested.filter((name) => starterExample(name))
  const show = params.get("show")
  return {
    items,
    unavailable: requested.length - items.length,
    appearance: readAppearance(params),
    show: show && items.includes(show) ? show : (items[0] ?? ""),
    framework: FRAMEWORKS.find((name) => name === params.get("framework")) ?? fallback.framework,
    tokens: TOKEN_SYSTEMS.find((name) => name === params.get("tokens")) ?? fallback.tokens,
  }
}

export function starterLink({ items, show, framework, tokens, appearance }: Starter) {
  return withAppearance(starterHref(items, framework, tokens, show), appearance)
}
