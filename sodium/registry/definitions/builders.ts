import { deps, TARGETS, type RegistryItem, type Framework, type RegistryFile } from "../contracts.ts"
const sharedLib = (name: string): RegistryFile => ({
  path: `shared/lib/sodium-${name}.ts`,
  target: `src/lib/sodium-${name}.ts`,
})

export function primitive(
  name: string,
  title: string,
  description: string,
  {
    source = name,
    ...requirements
  }: Partial<Pick<RegistryItem, "dependencies" | "registryDependencies">> & { source?: string } = {},
): RegistryItem {
  return {
    name,
    title,
    description,
    type: "registry:lib",
    layer: "primitive",
    category: "Foundation",
    sharedFiles: [sharedLib(source)],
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

type BlockDefinition = Omit<
  RegistryItem,
  "type" | "category" | "layer" | "sharedFiles" | "implementations" | "dependencies" | "registryDependencies"
> & {
  layer?: "component" | "block" | "template"
  registryDependencies: string[]
  helpers?: string[]
  styles?: string[]
  category?: "Blocks" | "Motion"
}
export const freeBlock = (definition: BlockDefinition): RegistryItem => {
  const { registryDependencies, helpers, styles, category, layer = "block", ...item } = definition
  return {
    ...item,
    ...ui(item.name, helpers, styles),
    layer,
    type: "registry:ui",
    category: category ?? "Blocks",
    dependencies: deps,
    registryDependencies: ["theme", ...registryDependencies],
    controls: [],
  }
}
