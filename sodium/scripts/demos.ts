import { readFileSync } from "node:fs"
import { posix } from "node:path"
import { parseSync } from "oxc-parser"
import { examplePath, filesFor, getItem, registry, resolveDependencies, type Framework } from "../registry/registry.ts"
import { variantPath, variantsFor } from "../registry/variants.ts"

export type DemoSource = { name: string; title: string; code: string; dependencies: string[] }
export type Demos = { example: DemoSource; variants: DemoSource[] }

const owners = new Map<string, string>()
for (const item of registry) {
  for (const { target } of filesFor(item, "solid")) {
    if (target.endsWith(".css")) continue
    const specifier = target.replace(/^src\//, "@/").replace(/\.tsx?$/, "")
    if (owners.has(specifier)) throw new Error(`Duplicate install target ${target}`)
    owners.set(specifier, item.name)
  }
}

function imports(path: string, code: string) {
  const parsed = parseSync(path, code)
  if (parsed.errors.length) throw new Error(`${path}: ${parsed.errors[0].message}`)
  return [
    ...parsed.module.staticImports.map((entry) => entry.moduleRequest.value),
    ...parsed.module.staticExports.flatMap((entry) => entry.entries.map(({ moduleRequest }) => moduleRequest?.value)),
  ].filter(
    (value): value is string =>
      !!value && (value.startsWith("@/") || value.startsWith(".") || value.startsWith("@registry/")),
  )
}

export function checkInstallImports(
  name: string,
  dependencies: readonly string[],
  files: readonly { path: string; target: string; content: string }[],
) {
  const used = new Set<string>()
  for (const file of files) {
    if (!/\.tsx?$/.test(file.target)) continue
    for (const specifier of imports(file.path, file.content)) {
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
    }
  }
  for (const dep of dependencies) {
    if (getItem(dep)?.layer && !used.has(dep))
      throw new Error(
        `${name}: remove "${dep}" from registryDependencies. Installed sources do not import it. Examples and variants resolve their own imports.`,
      )
  }
}

export function demoDependencies(component: string, path: string, code: string) {
  const installed = new Set(resolveDependencies(component).map((item) => item.name))
  const extra = new Set<string>()
  for (const value of imports(path, code)) {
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
