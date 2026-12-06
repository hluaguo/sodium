import { existsSync } from "node:fs"
import { readFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"
import solid from "@solidjs/vite-plugin"
import { createHighlighter, type Highlighter } from "shiki"
import { defineConfig, type Plugin } from "vite"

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
 *   { usage, example, files: [{ target, lang, code, html }] }
 */
function sodiumDocs(): Plugin {
  const INDEX = "virtual:sodium-docs"
  const PREFIX = `${INDEX}/`
  const registryFile = root("./registry/registry.ts")

  const loadRegistry = async () => {
    // Fresh copy on every load so edits to the registry show up in dev.
    const mod = await import(`${registryFile}?t=${Date.now()}`)
    return mod as typeof import("./registry/registry.ts")
  }

  return {
    name: "sodium:docs",
    resolveId(id) {
      if (id === INDEX || id.startsWith(PREFIX)) return `\0${id}`
    },
    async load(id) {
      if (!id.startsWith(`\0${INDEX}`)) return
      this.addWatchFile(registryFile)
      const { registry } = await loadRegistry()

      if (id === `\0${INDEX}`) {
        const entries = registry.map((item) => `${JSON.stringify(item.name)}: () => import(${JSON.stringify(PREFIX + item.name)})`)
        return `export default {${entries.join(",")}}`
      }

      const name = id.slice(`\0${PREFIX}`.length)
      const item = registry.find((i) => i.name === name)
      if (!item) throw new Error(`No registry item "${name}"`)

      const files = await Promise.all(
        item.files.map(async (file) => {
          const path = root(`./registry/${file.path}`)
          this.addWatchFile(path)
          const code = (await readFile(path, "utf8")).trimEnd()
          const lang = file.path.endsWith(".css") ? "css" : "tsx"
          return { target: file.target, lang, code, html: await highlight(code, lang) }
        }),
      )

      const parts = item.parts ?? [item.title]
      const usageCode = item.usage ? `import { ${parts.join(", ")} } from "@/components/ui/${item.name}"\n\n${item.usage}` : ""
      const usage = usageCode ? { code: usageCode, html: await highlight(usageCode, "tsx") } : null

      const examplePath = root(`./registry/examples/${item.name}.tsx`)
      let example = null
      if (existsSync(examplePath)) {
        this.addWatchFile(examplePath)
        const code = (await readFile(examplePath, "utf8")).trimEnd()
        example = { code, html: await highlight(code, "tsx") }
      }

      return `export default ${JSON.stringify({ usage, example, files })}`
    },
  }
}

export default defineConfig({
  plugins: [sodiumDocs(), solid()],
  resolve: {
    alias: {
      "@/components/ui": root("./registry/ui"),
      "@registry": root("./registry"),
      "@site": root("./site"),
    },
  },
  // ui-sdk: keep core out of pre-bundling so the app and @ui-sdk/solid share one copy.
  optimizeDeps: { exclude: ["@ui-sdk/core"] },
  // Let Tailscale MagicDNS names (*.ts.net) reach the dev server when run with --host.
  server: { allowedHosts: [".ts.net"] },
  build: { target: "es2023" },
})
