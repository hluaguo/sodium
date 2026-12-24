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

export function registryResolver(): Plugin {
  return {
    name: "sodium:registry-resolver",
    enforce: "pre",
    resolveId(source, importer) {
      const helper = source.match(/^@\/lib\/(sodium-[\w-]+)$/)?.[1]
      if (helper && existsSync(`${registryDirs.shared}lib/${helper}.ts`)) {
        return `${registryDirs.shared}lib/${helper}.ts`
      }
      const style = source.match(/^@\/styles\/(sodium-[\w-]+\.css)$/)?.[1]
      if (style && existsSync(`${registryDirs.shared}styles/${style}`)) return `${registryDirs.shared}styles/${style}`
      const framework = FRAMEWORKS.find((fw) => importer?.startsWith(registryDirs[fw]))
      if (!framework || !importer) return
      const ui = `${registryDirs[framework]}ui/`
      if (importer.startsWith(ui) && /^\.\/[\w-]+\.css$/.test(source)) {
        return `${registryDirs.shared}ui/${source.slice(2)}`
      }
      const prefixes = ["@/components/ui/", ...FRAMEWORKS.map((fw) => `${registryDirs[fw]}ui/`)]
      const prefix = prefixes.find((p) => source.startsWith(p))
      const name = prefix && source.slice(prefix.length).match(/^([\w-]+)(?:\.tsx)?$/)?.[1]
      if (name && existsSync(`${ui}${name}.tsx`)) return `${ui}${name}.tsx`
    },
  }
}
