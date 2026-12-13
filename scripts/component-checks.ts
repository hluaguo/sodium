import { existsSync, readFileSync, statSync } from "node:fs"
import { dirname, join, relative } from "node:path"
import { fileURLToPath } from "node:url"
import { definitionInputs, entryName } from "../sodium/scripts/definition-inputs.ts"
import { demoDependencies } from "../sodium/scripts/demos.ts"
import { components, filesFor, FRAMEWORKS, registry, resolveDependencies } from "../sodium/registry/registry.ts"
import { variantPath, variantsFor } from "../sodium/registry/variants.ts"

const playgroundControls: Record<string, string[]> = {
  collapsible: ["switch"],
  dialog: ["input"],
  drawer: ["checkbox"],
  field: ["input"],
  toast: ["button"],
}

export function registryChanges(path: string, before: string, after: string) {
  const previous = definitionInputs(path, before)
  const current = definitionInputs(path, after)
  if (previous[path] !== current[path]) return [path]
  return Object.keys(current).filter((key) => current[key] !== previous[key])
}

export function affectedComponents(paths: string[]): string[] | undefined {
  const changed = new Set(paths)
  const matched = new Set<string>()
  const owners = new Set<string>()
  const pages = new Set<string>()
  for (const path of changed) {
    const [scope, kind] = path.split("/")
    if (scope === "shared" && (kind === "ui" || kind === "lib")) continue
    if (FRAMEWORKS.some((framework) => framework === scope) && ["ui", "examples", "variants"].includes(kind)) continue
    const name = entryName(path)
    if (!name || !components.some((item) => item.name === name)) return undefined
    matched.add(path)
    if (path.startsWith("variants.ts#")) pages.add(name)
    else owners.add(name)
  }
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
  const names = new Set<string>(pages)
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
        if (demoDependencies(item.name, demo, source).some((name) => affected.has(name))) names.add(item.name)
      }
    }
  }
  return matched.size === changed.size && names.size ? [...names] : undefined
}

const root = fileURLToPath(new URL("..", import.meta.url))
const previewRoots = ["index.html", "site/main.tsx", "site/pages/component.tsx", "site/pages/primitives.tsx"]
const reference =
  /(?:\bimport|\bexport)\s[^'"`;]*?\bfrom\s*["']([^"']+)["']|\b(import)\s*\(\s*["']([^"']+)["']\s*\)|\bimport\s+["']([^"']+)["']|@import\s+(?:url\()?["']([^"']+)["']|\burl\(\s*["']?(\.[^"')]+)|\bsrc="(\/site\/[^"]+)"/g

function resolveSite(from: string, specifier: string) {
  const base = specifier.startsWith("/") ? join(root, specifier) : join(root, dirname(from), specifier)
  for (const candidate of ["", ".ts", ".tsx", ".css", "/index.ts", "/index.tsx"]) {
    const path = base + candidate
    if (existsSync(path) && statSync(path).isFile()) return relative(root, path)
  }
  return undefined
}

let previewFiles: Set<string> | undefined

export function sitePreviewFiles() {
  if (previewFiles) return previewFiles
  const found = new Set<string>()
  const queue = [...previewRoots]
  for (let file; (file = queue.shift());) {
    if (found.has(file)) continue
    found.add(file)
    if (!/\.(?:tsx?|css|html)$/.test(file)) continue
    for (const match of readFileSync(join(root, file), "utf8").matchAll(reference)) {
      const lazy = match[2] === "import"
      const specifier = match[1] ?? match[3] ?? match[4] ?? match[5] ?? match[6] ?? match[7]
      if (!specifier || !/^[./]/.test(specifier) || (lazy && file === "site/app.tsx")) continue
      const path = resolveSite(file, specifier)
      if (path?.startsWith("site/") || path === "index.html") queue.push(path)
    }
  }
  return (previewFiles = found)
}
