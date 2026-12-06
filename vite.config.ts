import { existsSync } from "node:fs"
import { readFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"
import solid from "@solidjs/vite-plugin"
import { createHighlighter, type Highlighter } from "shiki"
import { defineConfig, type Plugin } from "vite"
import { registryResolver, registryDirs } from "./scripts/registry-resolver.ts"

const root = (path: string) => fileURLToPath(new URL(path, import.meta.url))

let highlighter: Promise<Highlighter> | undefined
async function highlight(code: string, lang: "tsx" | "css" | "bash" | "json") {
  highlighter ??= createHighlighter({
    themes: ["github-light", "github-dark"],
    langs: ["tsx", "css", "bash", "json"],
  })
  return (await highlighter).codeToHtml(code, {
    lang,
    themes: { light: "github-light", dark: "github-dark" },
    defaultColor: false,
  })
}

/**
 * Per-component docs data, highlighted at build time so the site ships no
 * highlighter. `virtual:sodium-docs` maps each component to a lazy chunk:
 *   { react: { usage, example, files }, solid: { usage, example, files } }
 * with files as [{ target, lang, code, html }].
 */
function sodiumDocs(): Plugin {
  const INDEX = "virtual:sodium-docs"
  const PREFIX = `${INDEX}/`
  const registryFile = root("./registry/registry.ts")

  let cachedRegistry: Promise<typeof import("./registry/registry.ts")> | undefined
  const loadRegistry = () => {
    cachedRegistry ??= import(`${registryFile}?t=${Date.now()}`) as Promise<typeof import("./registry/registry.ts")>
    return cachedRegistry
  }

  return {
    name: "sodium:docs",
    handleHotUpdate(ctx) {
      if (ctx.file === registryFile) cachedRegistry = undefined
    },
    resolveId(id) {
      if (id === INDEX || id.startsWith(PREFIX)) return `\0${id}`
    },
    async load(id) {
      if (!id.startsWith(`\0${INDEX}`)) return
      this.addWatchFile(registryFile)
      const { registry, FRAMEWORKS, filesFor, usageFor } = await loadRegistry()

      if (id === `\0${INDEX}`) {
        const entries = registry.map((item) => `${JSON.stringify(item.name)}: () => import(${JSON.stringify(PREFIX + item.name)})`)
        return `export default {${entries.join(",")}}`
      }

      const name = id.slice(`\0${PREFIX}`.length)
      const item = registry.find((i) => i.name === name)
      if (!item) throw new Error(`No registry item "${name}"`)

      const read = async (path: string) => {
        this.addWatchFile(path)
        return (await readFile(path, "utf8")).trimEnd()
      }
      const parts = item.parts ?? [item.title]

      // One entry per framework: { usage, example, files }.
      const data: Record<string, unknown> = {}
      for (const framework of FRAMEWORKS) {
        const files = await Promise.all(
          filesFor(item, framework).map(async (file) => {
            const code = await read(root(`./registry/${file.path}`))
            const lang = file.path.endsWith(".css") ? "css" : "tsx"
            return { target: file.target, lang, code, html: await highlight(code, lang) }
          }),
        )
        const usageSource = usageFor(item, framework)
        const usageCode = usageSource ? `import { ${parts.join(", ")} } from "@/components/ui/${item.name}"\n\n${usageSource}` : ""
        const usage = usageCode ? { code: usageCode, html: await highlight(usageCode, "tsx") } : null

        const examplePath = root(`./registry/${framework}/examples/${item.name}.tsx`)
        let example = null
        if (existsSync(examplePath)) {
          const code = await read(examplePath)
          example = { code, html: await highlight(code, "tsx") }
        }
        data[framework] = { usage, example, files }
      }

      return `export default ${JSON.stringify(data)}`
    },
  }
}

export default defineConfig({
  // Live demos use Solid only; React source is read as text for code and docs.
  plugins: [sodiumDocs(), registryResolver(), solid()],
  resolve: {
    alias: {
      "@/components/ui": registryDirs.solid + "ui",
      "@blocks": root("./premium/registry/solid/blocks"),
      "@registry": root("./registry"),
      "@site": root("./site"),
    },
  },
  // ui-sdk: keep core out of pre-bundling so the app and @ui-sdk/solid share one copy.
  optimizeDeps: { exclude: ["@ui-sdk/core"] },
  // Let Tailscale MagicDNS names (*.ts.net) reach the dev server when run with --host.
  server: { allowedHosts: [".ts.net"], fs: { deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**"] } },
  build: { target: "es2023" },
})
