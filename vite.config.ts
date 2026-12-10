import { createHash } from "node:crypto"
import { existsSync } from "node:fs"
import { readFile, realpath } from "node:fs/promises"
import { extname, resolve, sep } from "node:path"
import { fileURLToPath } from "node:url"
import solid from "@solidjs/vite-plugin"
import { createHighlighter, type Highlighter } from "shiki"
import { defineConfig, type Plugin } from "vite"
import { cachedHighlighter } from "./scripts/highlight-cache.ts"
import { registryResolver, registryDirs } from "./sodium/scripts/registry-resolver.ts"

const root = (path: string) => fileURLToPath(new URL(path, import.meta.url))

let highlighter: Promise<Highlighter> | undefined
async function renderHighlight(code: string, lang: "tsx" | "css" | "bash" | "json") {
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
 *   { react: { usage, example, variants, files }, solid: { … } }
 * with files as [{ target, lang, code, html }] and variants as [{ name, title, code, html }].
 */
function sodiumDocs(): Plugin {
  const INDEX = "virtual:sodium-docs"
  const PREFIX = `${INDEX}/`
  const registryFile = root("./sodium/registry/registry.ts")
  const variantsFile = root("./sodium/registry/variants.ts")
  const publicRegistry = root("./public/r")
  const registryTypes = new Map([
    [".json", "application/json; charset=utf-8"],
    [".md", "text/markdown; charset=utf-8"],
    [".txt", "text/plain; charset=utf-8"],
  ])

  let cachedRegistry: Promise<typeof import("./sodium/registry/registry.ts")> | undefined
  const loadRegistry = () => {
    cachedRegistry ??= import(`${registryFile}?t=${Date.now()}`) as Promise<
      typeof import("./sodium/registry/registry.ts")
    >
    return cachedRegistry
  }
  let cachedVariants: Promise<typeof import("./sodium/registry/variants.ts")> | undefined
  const loadVariants = () => {
    cachedVariants ??= import(`${variantsFile}?t=${Date.now()}`) as Promise<
      typeof import("./sodium/registry/variants.ts")
    >
    return cachedVariants
  }

  let highlight: (code: string, lang: "tsx" | "css", slot: string) => Promise<string> = renderHighlight
  return {
    name: "sodium:docs",
    async configResolved(config) {
      if (config.command !== "build") return
      // Include the renderer settings and pinned grammar/theme dependencies in every entry's key.
      const version = createHash("sha256").update(process.version)
      for (const file of ["./vite.config.ts", "./pnpm-lock.yaml"]) version.update(await readFile(root(file)))
      highlight = cachedHighlighter(
        resolve(config.cacheDir, "sodium-highlights"),
        version.digest("hex"),
        renderHighlight,
      )
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = req.url?.split("?", 1)[0]
        if (!path?.startsWith("/r/") || (req.method !== "GET" && req.method !== "HEAD")) return next()

        let filename: string
        try {
          filename = decodeURIComponent(path.slice(3))
        } catch {
          res.writeHead(400).end()
          return
        }
        const contentType = registryTypes.get(extname(filename))
        if (!contentType) return next()

        const candidate = resolve(publicRegistry, filename)
        const missing = () =>
          res
            .writeHead(404, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-cache" })
            .end("Not found\n")
        if (!candidate.startsWith(publicRegistry + sep) || filename.includes("\0")) {
          missing()
          return
        }
        try {
          const file = await realpath(candidate)
          if (!file.startsWith(publicRegistry + sep)) {
            missing()
            return
          }
          const body = await readFile(file)
          res.writeHead(200, {
            "Content-Type": contentType,
            "Content-Length": body.length,
            "Cache-Control": "no-cache",
          })
          res.end(req.method === "HEAD" ? undefined : body)
        } catch (error) {
          if (["ENOENT", "ENOTDIR", "EISDIR"].includes((error as NodeJS.ErrnoException).code ?? "")) missing()
          else next(error)
        }
      })
    },
    handleHotUpdate(ctx) {
      if (ctx.file === registryFile) cachedRegistry = undefined
      if (ctx.file === variantsFile) cachedVariants = undefined
    },
    resolveId(id) {
      if (id === INDEX || id.startsWith(PREFIX)) return `\0${id}`
    },
    async load(id) {
      if (!id.startsWith(`\0${INDEX}`)) return
      this.addWatchFile(registryFile)
      this.addWatchFile(variantsFile)
      const { registry, FRAMEWORKS, filesFor, usageFor } = await loadRegistry()
      const { variantsFor, variantPath } = await loadVariants()

      if (id === `\0${INDEX}`) {
        const entries = registry.map(
          (item) => `${JSON.stringify(item.name)}: () => import(${JSON.stringify(PREFIX + item.name)})`,
        )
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
            const code = await read(root(`./sodium/registry/${file.path}`))
            const lang = file.path.endsWith(".css") ? "css" : "tsx"
            return { target: file.target, lang, code, html: await highlight(code, lang, file.path) }
          }),
        )
        const usageSource = usageFor(item, framework)
        const usageCode = usageSource
          ? `import { ${parts.join(", ")} } from "@/components/ui/${item.name}"\n\n${usageSource}`
          : ""
        const usage = usageCode
          ? { code: usageCode, html: await highlight(usageCode, "tsx", `usage/${framework}/${item.name}`) }
          : null

        const exampleSource = `${framework}/examples/${item.name}.tsx`
        const examplePath = root(`./sodium/registry/${exampleSource}`)
        let example = null
        if (existsSync(examplePath)) {
          const code = await read(examplePath)
          example = { code, html: await highlight(code, "tsx", exampleSource) }
        }
        const variants = await Promise.all(
          variantsFor(item.name).map(async (variant) => {
            const source = variantPath(framework, item.name, variant.name)
            const code = await read(root(`./sodium/registry/${source}`))
            return { ...variant, code, html: await highlight(code, "tsx", source) }
          }),
        )
        data[framework] = { usage, example, variants, files }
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
      "@registry": root("./sodium/registry"),
      "@site": root("./site"),
    },
    // Registry sources live in sodium/; keep one copy of each runtime whichever node_modules resolves first.
    dedupe: ["solid-js", "@solidjs/web", "@ui-sdk/core", "@ui-sdk/solid"],
  },
  // ui-sdk: keep core out of pre-bundling so the app and @ui-sdk/solid share one copy.
  optimizeDeps: { exclude: ["@ui-sdk/core"] },
  // Let Tailscale MagicDNS names (*.ts.net) reach the dev server when run with --host.
  server: { allowedHosts: [".ts.net"], fs: { deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**"] } },
  build: { target: "es2023" },
})
