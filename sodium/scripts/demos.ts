import { readFileSync } from "node:fs"
import { posix } from "node:path"
import { parseSync } from "oxc-parser"
import {
  examplePath,
  filesFor,
  getItem,
  registry,
  resolveDependencies,
  TARGETS,
  type RegistryItem,
  type Framework,
} from "../registry/registry.ts"
import { variantPath, variantsFor } from "../registry/variants.ts"

export type DemoSource = { name: string; title: string; code: string; dependencies: string[] }
export type Demos = { example: DemoSource; variants: DemoSource[] }

const owners = new Map<string, string>()
const uiRoot = TARGETS.ui.replace(/^src\//, "@/") + "/"
for (const item of registry) {
  for (const { target } of filesFor(item, "solid")) {
    if (target.endsWith(".css")) continue
    const specifier = target.replace(/^src\//, "@/").replace(/\.tsx?$/, "")
    if (owners.has(specifier)) throw new Error(`Duplicate install target ${target}`)
    owners.set(specifier, item.name)
  }
}

function sourceModule(path: string, code: string) {
  const parsed = parseSync(path, code)
  if (parsed.errors.length) throw new Error(`${path}: ${parsed.errors[0].message}`)
  return parsed.module
}

export function sdkControls(item: RegistryItem, framework: Framework) {
  const modules = new Set<string>()
  const prefix = `@ui-sdk/${framework}/`
  for (const { path } of item.implementations?.[framework] ?? []) {
    const code = readFileSync(new URL("../registry/" + path, import.meta.url), "utf8")
    const { staticImports, staticExports } = sourceModule(path, code)
    for (const { moduleRequest, entries } of staticImports)
      if (entries.some((entry) => !entry.isType)) modules.add(moduleRequest.value)
    for (const { entries } of staticExports)
      for (const { moduleRequest, isType } of entries) if (moduleRequest && !isType) modules.add(moduleRequest.value)
  }
  return [...modules].flatMap((specifier) => {
    if (!specifier.startsWith(prefix)) return []
    const name = specifier.slice(prefix.length)
    if (name === "primitive") return []
    return [{ module: specifier, docs: `https://ui-sdk.dev/docs/${framework}/components/${name}` }]
  })
}

function imports(path: string, code: string) {
  const parsed = sourceModule(path, code)
  const local = (specifier: string) => /^(?:@\/|\.|@registry\/)/.test(specifier)
  return [
    ...parsed.staticImports.map(({ moduleRequest, entries }) => ({
      specifier: moduleRequest.value,
      runtime: entries.some((entry) => !entry.isType),
    })),
    ...parsed.staticExports.flatMap(({ entries }) =>
      entries.flatMap(({ moduleRequest }) =>
        moduleRequest ? [{ specifier: moduleRequest.value, runtime: false }] : [],
      ),
    ),
  ].filter(({ specifier }) => local(specifier))
}

export function checkInstallImports(
  { name, layer, registryDependencies: dependencies }: RegistryItem,
  files: readonly { path: string; target: string; content: string }[],
) {
  const used = new Set<string>()
  const required = layer === "template" ? "block" : layer === "block" ? "component" : undefined
  const parts = new Set<string>()
  for (const file of files) {
    if (!/\.tsx?$/.test(file.target)) continue
    for (const { specifier, runtime } of imports(file.path, file.content)) {
      if (specifier.endsWith(".css")) continue
      const target = specifier.startsWith(".")
        ? posix.join(posix.dirname(file.target), specifier).replace(/^src\//, "@/")
        : specifier
      const owner = owners.get(target.replace(/\.tsx?$/, ""))
      if (!owner) throw new Error(`${file.path}: import ${specifier} has no registry owner at its install target.`)
      if (owner === name) continue
      if (!dependencies.includes(owner))
        throw new Error(`${file.path}: add "${owner}" to ${name}.registryDependencies for direct import ${specifier}.`)
      used.add(owner)
      if (required && runtime && target.startsWith(uiRoot) && getItem(owner)?.layer === required) parts.add(owner)
    }
  }
  for (const dep of dependencies) {
    if (getItem(dep)?.layer && !used.has(dep))
      throw new Error(
        `${name}: remove "${dep}" from registryDependencies. Installed sources do not import it. Examples and variants resolve their own imports.`,
      )
  }
  if (required && parts.size < 2)
    throw new Error(
      `${name}: a ${layer} needs multiple ${required}s. Compose them in the installed UI or review the layer in docs/layering.md. Examples, re-exports and type imports do not count.`,
    )
}

export function demoDependencies(component: string, path: string, code: string) {
  const installed = new Set(resolveDependencies(component).map((item) => item.name))
  const extra = new Set<string>()
  for (const { specifier: value } of imports(path, code)) {
    const owner = owners.get(value.replace(/\.tsx?$/, ""))
    if (!owner) throw new Error(`${path}: import ${value} must resolve to a public registry item`)
    if (!installed.has(owner)) extra.add(owner)
  }
  return [...extra]
}

export function demosFor(framework: Framework, component: string): Demos {
  const item = getItem(component)
  if (!item || !item.layer) throw new Error(`Unknown example: ${component}`)
  function read(path: string, name: string, title: string) {
    const code = readFileSync(new URL("../registry/" + path, import.meta.url), "utf8")
    return { name, title, code, dependencies: demoDependencies(component, path, code) }
  }
  return {
    example: read(examplePath(item, framework), "example", item.layer === "primitive" ? "Usage" : "Complete example"),
    variants: variantsFor(component).map((v) => read(variantPath(framework, component, v.name), v.name, v.title)),
  }
}
