import type { BentoShape } from "./shared/lib/sodium-bento"

export const UI_SDK_VERSION = "0.1.0-beta.25"
export const SOLID_VERSION = "^2.0.4"
export const REACT_VERSION = "^19.0.0"

export type Framework = "react" | "solid"
export const FRAMEWORKS: Framework[] = ["react", "solid"]

export const deps = [`@ui-sdk/core@${UI_SDK_VERSION}`]

function frameworkInfo(label: string, agentImport: string, versions: Record<string, string>) {
  const dependencies = Object.entries(versions).map(([name, version]) => `${name}@${version}`)
  return {
    label,
    agentImport,
    dependencies,
    packages: [...dependencies, ...deps],
  }
}

export const FRAMEWORK_INFO = {
  react: frameworkInfo("React", "@ui-sdk/react/agent", {
    react: REACT_VERSION,
    "react-dom": REACT_VERSION,
    "@ui-sdk/react": UI_SDK_VERSION,
  }),
  solid: frameworkInfo("Solid", "@ui-sdk/solid/agent", {
    "solid-js": SOLID_VERSION,
    "@solidjs/web": SOLID_VERSION,
    "@ui-sdk/solid": UI_SDK_VERSION,
  }),
} satisfies Record<Framework, ReturnType<typeof frameworkInfo>>

export const TARGETS = {
  ui: "src/components/ui",
  styles: "src/styles",
} as const

export type TokenSystem = "css" | "tailwind"
export const TOKEN_SYSTEMS: TokenSystem[] = ["css", "tailwind"]
export const TOKEN_SYSTEM_INFO = {
  css: { label: "CSS", themeItem: "theme", stylesheet: `${TARGETS.styles}/sodium.css` },
  tailwind: { label: "Tailwind", themeItem: "theme-tailwind", stylesheet: `${TARGETS.styles}/sodium-tailwind.css` },
} as const satisfies Record<TokenSystem, { label: string; themeItem: string; stylesheet: string }>

export type Category =
  | "Foundation"
  | "Action"
  | "Input"
  | "Choice"
  | "Navigation"
  | "Disclosure"
  | "Overlay"
  | "Display"
  | "Interaction"
  | "Agent"
  | "Motion"
  | "Blocks"

export const CATEGORIES: Category[] = [
  "Action",
  "Input",
  "Choice",
  "Navigation",
  "Disclosure",
  "Overlay",
  "Display",
  "Interaction",
  "Agent",
  "Motion",
  "Blocks",
]

export type Prop = {
  name: string
  type: string
  default?: string
  description: string
  part?: string
}

export type Control =
  | { name: string; kind: "select"; options: string[]; default: string }
  | { name: string; kind: "boolean"; default: boolean }
  | { name: string; kind: "text"; default: string }

export type RegistryFile = { path: string; target: string }

export const REGISTRY_LAYERS = ["primitive", "component", "block", "template"] as const
export type RegistryLayer = (typeof REGISTRY_LAYERS)[number]

export type Installation = {
  sharedFiles: RegistryFile[]
  implementations?: Record<Framework, RegistryFile[]>
  dependencies: string[]
  registryDependencies: string[]
}

export type Composition = {
  layer: RegistryLayer | null
  type: "registry:ui" | "registry:style" | "registry:lib"
}

export type DemoStep = { ref: string; action: string; args?: unknown[] }
export type Showcase = {
  category: Category
  preview?: BentoShape
  previewCompactTall?: boolean
  controls?: Control[]
  block?: { group: string; features: string[]; steps: DemoStep[] }
}

export type Documentation = {
  parts?: string[]
  usage?: string
  usageReact?: string
  props?: Prop[]
  attributes?: { part: string; attrs: string[] }[]
  keyboard?: [keys: string, action: string][]
}

export type AgentCapabilities = { actions: string[]; reads: string[]; note?: string }
export type RegistryItem = Installation &
  Composition &
  Showcase &
  Documentation & {
    name: string
    title: string
    description: string
    agent?: AgentCapabilities
  }

export type CatalogItem = Omit<
  RegistryItem,
  "implementations" | "sharedFiles" | "dependencies" | keyof Documentation | "agent" | "block"
> & { block?: Pick<NonNullable<Showcase["block"]>, "group" | "features"> }
export function projectItem({
  name,
  title,
  type,
  description,
  layer,
  category,
  preview,
  previewCompactTall,
  controls,
  block,
  registryDependencies,
}: RegistryItem): CatalogItem {
  return {
    name,
    title,
    type,
    description,
    layer,
    category,
    preview,
    previewCompactTall,
    controls,
    block: block ? { group: block.group, features: block.features } : undefined,
    registryDependencies,
  }
}

export function itemHref(item: CatalogItem) {
  if (item.layer === "primitive") return `/primitives#${item.name}`
  if (item.layer === "template") return `/templates/${item.name}`
  return `/${item.block ? "blocks" : "components"}/${item.name}`
}

export function examplePath(item: Pick<RegistryItem, "name" | "layer">, framework: Framework) {
  return item.layer === "primitive" ? `shared/examples/${item.name}.ts` : `${framework}/examples/${item.name}.tsx`
}

export function previewHref(example: string, theme?: "dark" | "light") {
  const params = new URLSearchParams({ example })
  if (theme) params.set("theme", theme)
  return "/preview?" + params
}

export function starterHref(items: readonly string[], framework?: Framework, tokens?: TokenSystem, show?: string) {
  const params = new URLSearchParams({ items: items.join(",") })
  if (framework) params.set("framework", framework)
  if (tokens) params.set("tokens", tokens)
  if (show && show !== items[0]) params.set("show", show)
  return "/starter?" + params
}

export function resourcesFor(item: CatalogItem, framework: Framework) {
  const ui = item.type === "registry:ui"
  const documented = ui || item.layer === "primitive"
  return {
    page: documented ? itemHref(item) : null,
    docs: documented ? `/r/${framework}/${item.name}.md` : null,
    preview: ui ? previewHref(item.name) : null,
    starter: ui ? starterHref([item.name], framework) : null,
  }
}

export function usageFor(item: Pick<Documentation, "usage" | "usageReact">, framework: Framework) {
  return framework === "react" ? (item.usageReact ?? item.usage) : item.usage
}
