import { readAppearance, themeCss, withAppearance, type ThemeSettings } from "./theme-settings.ts"
import { pageParams, readPageLayout, type PageLayout } from "./starter-layout.ts"
import {
  FRAMEWORK_INFO,
  FRAMEWORKS,
  TOKEN_SYSTEM_INFO,
  TOKEN_SYSTEMS,
  getItem,
  starterHref,
  type Framework,
  type RegistryItem,
  type TokenSystem,
} from "./catalog.ts"
import { variantsFor } from "../../sodium/registry/variants.ts"

export type StarterPreset = { name: string; items: string[]; page?: PageLayout }

export const starterPresets: StarterPreset[] = [
  { name: "Analytics", items: ["benchmark-report", "metric-explorer", "activity-heatmap"] },
  {
    name: "Dashboard",
    items: ["interactive-metric-card", "histogram", "activity-heatmap"],
    page: { heading: "Operations", widths: { "interactive-metric-card": 6, histogram: 6 }, gap: 24 },
  },
  { name: "Data", items: ["data-explorer", "csv-import", "column-profile", "data-table/search"] },
  { name: "Events", items: ["conference-schedule", "meeting-planner", "calendar/unavailable", "availability-grid"] },
  { name: "Account", items: ["sign-in", "account-settings", "api-keys"] },
  { name: "Agent", items: ["agent-composer", "conversation", "execution-inspector"] },
  { name: "Portfolio", items: ["portfolio", "navbar/island", "work-grid"] },
  { name: "Motion", items: ["slat-reveal", "split-flap", "text-highlight", "mosaic-reveal"] },
]

export function presetLink({ items, page }: StarterPreset) {
  return starterHref(items) + (page ? "&" + pageParams(items, page) : "")
}

export type StarterSettings = {
  framework: Framework
  tokens: TokenSystem
}

export type Starter = StarterSettings & {
  items: string[]
  show: string
  unavailable?: number
  sourceOnly?: boolean
  appearance?: ThemeSettings
  page?: PageLayout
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
    sourceOnly: params.get("format") === "source",
    page: readPageLayout(params, names),
    appearance: readAppearance(params),
    show: show && items.includes(show) ? show : (items[0] ?? ""),
    framework: FRAMEWORKS.find((name) => name === params.get("framework")) ?? fallback.framework,
    tokens: TOKEN_SYSTEMS.find((name) => name === params.get("tokens")) ?? fallback.tokens,
  }
}

export function starterLink({ items, show, framework, tokens, appearance, sourceOnly, page }: Starter) {
  let link = starterHref(items, framework, tokens, show)
  if (page) link += "&" + pageParams(items, page)
  return withAppearance(sourceOnly ? link + "&format=source" : link, appearance)
}

export function pagePreviewLink(items: string[], page: PageLayout, dark: boolean, appearance?: ThemeSettings) {
  const params = pageParams(items, page)
  params.set("items", items.join(","))
  params.set("theme", dark ? "dark" : "light")
  return withAppearance("/preview?" + params, appearance)
}

export function starterPrompt(starter: Starter, origin: string) {
  const { framework, tokens, items, appearance } = starter
  const theme = TOKEN_SYSTEM_INFO[tokens]
  const names = new Set(items.map((id) => id.split("/")[0]))
  return [
    `Integrate these Sodium examples into my existing ${FRAMEWORK_INFO[framework].label} app. Keep my routes, entry point and build configuration.`,
    `Preview the selection at ${origin}${starterLink(starter)}`,
    `Read ${origin}/llms.txt and the following ${framework} registry docs for source, variants and dependency order.`,
    ...Array.from(names, (name) => `- ${origin}/r/${framework}/${name}.md`),
    "",
    "Use these examples, including any additional dependencies for each variant.",
    ...items.map((id) => `- ${id} (${starterExample(id)!.title})`),
    ...(starter.page
      ? [
          "",
          "Compose the examples on one responsive page in this order. Use the layout from the preview.",
          `Column spans out of 12: ${items.map((id) => starter.page!.widths[id] ?? 12).join(", ")}. Use a ${starter.page.gap}px gap and stack the sections below a 640px content width.`,
        ]
      : []),
    "",
    `Use ${theme.label} tokens from ${origin}/r/${framework}/${theme.themeItem}.json. Import ${theme.stylesheet} once.`,
    ...(tokens === "tailwind" ? ["Merge the Tailwind v4 entry with the existing one so Tailwind loads once."] : []),
    ...(appearance ? ["Apply these overrides after the theme.", themeCss(appearance)] : []),
    "Reuse compatible dependencies. Preserve local edits when merging source files. Adapt the examples to the app and verify the build.",
  ].join("\n")
}
