import { existsSync, readFileSync } from "node:fs"
import { components, filesFor, FRAMEWORKS, registry, resolveDependencies } from "../sodium/registry/registry.ts"
import { variantPath, variantsFor } from "../sodium/registry/variants.ts"

const playgroundControls: Record<string, string[]> = {
  collapsible: ["switch"],
  dialog: ["input"],
  drawer: ["checkbox"],
  field: ["input"],
  toast: ["button"],
}

export function affectedComponents(paths: string[]): string[] | undefined {
  if (paths.some((path) => !/^(?:(?:solid|react)\/(?:ui|examples|variants)|shared\/(?:ui|lib))\//.test(path)))
    return undefined
  const changed = new Set(paths)
  const matched = new Set<string>()
  const owners = new Set<string>()
  for (const item of registry) {
    for (const framework of FRAMEWORKS) {
      for (const file of filesFor(item, framework)) {
        if (!changed.has(file.path)) continue
        matched.add(file.path)
        owners.add(item.name)
      }
    }
  }
  const affected = new Set(
    registry
      .filter((item) => resolveDependencies(item.name).some((dep) => owners.has(dep.name)))
      .map((item) => item.name),
  )
  if (affected.has("bento-layout")) return undefined
  const imports = new Set<string>()
  for (const item of registry.filter((item) => affected.has(item.name))) {
    for (const framework of FRAMEWORKS) {
      for (const file of filesFor(item, framework))
        imports.add(file.target.replace(/^src\//, "@/").replace(/\.tsx?$/, ""))
    }
  }
  const names = new Set<string>()
  for (const item of components) {
    if (affected.has(item.name) || playgroundControls[item.name]?.some((name) => affected.has(name)))
      names.add(item.name)
    for (const framework of FRAMEWORKS) {
      const demos = [
        `${framework}/examples/${item.name}.tsx`,
        ...variantsFor(item.name).map((v) => variantPath(framework, item.name, v.name)),
      ]
      for (const demo of demos) {
        if (changed.has(demo)) {
          matched.add(demo)
          names.add(item.name)
        }
        if (names.has(item.name)) continue
        const url = new URL(`../sodium/registry/${demo}`, import.meta.url)
        if (!existsSync(url)) return undefined
        const source = readFileSync(url, "utf8")
        for (const [, specifier] of source.matchAll(
          /(?:\bfrom\s+|\bimport\s*\(?\s*)["']((?:@\/|@registry\/|\.{1,2}\/)[^"']+)["']/g,
        )) {
          if (!specifier.startsWith("@/components/ui/") && !specifier.startsWith("@/lib/")) return undefined
          if (imports.has(specifier.replace(/\.tsx?$/, ""))) names.add(item.name)
        }
      }
    }
  }
  return matched.size === changed.size && names.size ? [...names] : undefined
}
