import { existsSync } from "node:fs"
import { fileURLToPath } from "node:url"
import type { Plugin } from "vite"
import { FRAMEWORKS } from "../registry/registry.ts"

const root = (path: string) => fileURLToPath(new URL(`../registry/${path}`, import.meta.url))

export const registryDirs = {
  react: root("react/"),
  solid: root("solid/"),
  shared: root("shared/"),
}

/**
 * Both frameworks' source files are written as they'll sit in a user's project:
 * `./<name>.css` and `@/components/ui/<name>`. In this repo, resolve CSS to
 * the shared source and component imports to the importing framework's wrappers.
 * Site chrome and benchmark entry points keep their app's own default alias.
 */
export function registryResolver(): Plugin {
  return {
    name: "sodium:registry-resolver",
    enforce: "pre",
    resolveId(source, importer) {
      const helper = source.match(/^@\/lib\/(sodium-[\w-]+)$/)?.[1]
      if (helper && existsSync(`${registryDirs.shared}lib/${helper}.ts`)) {
        return `${registryDirs.shared}lib/${helper}.ts`
      }
      const framework = FRAMEWORKS.find((fw) => importer?.startsWith(registryDirs[fw]))
      if (!framework || !importer) return
      const ui = `${registryDirs[framework]}ui/`
      if (importer.startsWith(ui) && /^\.\/[\w-]+\.css$/.test(source)) {
        return `${registryDirs.shared}ui/${source.slice(2)}`
      }
      // Vite may have already expanded the app's alias (usually to Solid).
      const prefixes = ["@/components/ui/", ...FRAMEWORKS.map((fw) => `${registryDirs[fw]}ui/`)]
      const prefix = prefixes.find((p) => source.startsWith(p))
      const name = prefix && source.slice(prefix.length).match(/^([\w-]+)(?:\.tsx)?$/)?.[1]
      if (name && existsSync(`${ui}${name}.tsx`)) return `${ui}${name}.tsx`
    },
  }
}
