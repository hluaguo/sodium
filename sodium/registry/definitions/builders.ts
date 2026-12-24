import { deps, TARGETS, type RegistryItem, type Framework, type RegistryFile } from "../contracts.ts"
const sharedLib = (name: string): RegistryFile => ({
  path: `shared/lib/sodium-${name}.ts`,
  target: `src/lib/sodium-${name}.ts`,
})

const sharedStyle = (name: string): RegistryFile => ({
  path: `shared/styles/sodium-${name}.css`,
  target: `${TARGETS.styles}/sodium-${name}.css`,
})

export function primitive(
  name: string,
  title: string,
  description: string,
  {
    source = name,
    styled = false,
    ...requirements
  }: Partial<Pick<RegistryItem, "dependencies" | "registryDependencies">> & { source?: string; styled?: boolean } = {},
): RegistryItem {
  return {
    name,
    title,
    description,
    type: "registry:lib",
    layer: "primitive",
    category: "Foundation",
    sharedFiles: [sharedLib(source), ...(styled ? [sharedStyle(name)] : [])],
    dependencies: [],
    registryDependencies: [],
    ...requirements,
  }
}

export const ui = (name: string, helpers: string[] = [], styles: string[] = []) => {
  const implementation = (framework: Framework) => [
    { path: `${framework}/ui/${name}.tsx`, target: `${TARGETS.ui}/${name}.tsx` },
  ]
  const stylesheets = [...styles, name].map((css) => ({
    path: `shared/ui/${css}.css`,
    target: `${TARGETS.ui}/${css}.css`,
  }))
  return {
    layer: "component" as const,
    sharedFiles: [...stylesheets, ...helpers.map(sharedLib)],
    implementations: { react: implementation("react"), solid: implementation("solid") },
  }
}

export function section(...args: Parameters<typeof ui>) {
  return { ...ui(...args), layer: "block" as const }
}

type ShowcaseDefinition = Omit<
  RegistryItem,
  "type" | "category" | "layer" | "sharedFiles" | "implementations" | "dependencies" | "registryDependencies"
> & {
  layer: "component" | "block" | "template"
  registryDependencies: string[]
  helpers?: string[]
  styles?: string[]
  category?: "Motion"
}
export const showcase = (definition: ShowcaseDefinition): RegistryItem => {
  const { registryDependencies, helpers, styles, category, layer, viewport, ...item } = definition
  return {
    ...item,
    ...ui(item.name, helpers, styles),
    layer,
    ...(viewport && { viewport }),
    showcase: true,
    type: "registry:ui",
    category: category ?? (layer === "component" ? "Display" : layer === "template" ? "Templates" : "Blocks"),
    dependencies: deps,
    registryDependencies: ["theme", ...registryDependencies],
    controls: [],
  }
}
