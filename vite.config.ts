import { createHash } from "node:crypto"
import { existsSync } from "node:fs"
import { readFile, realpath } from "node:fs/promises"
import { extname, resolve, sep } from "node:path"
import { fileURLToPath } from "node:url"
import solid from "@solidjs/vite-plugin"
import { createHighlighter, type Highlighter } from "shiki"
import { defineConfig, type Plugin, type ViteDevServer } from "vite"
import { demoDependencies } from "./sodium/scripts/demos.ts"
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

  let dev: ViteDevServer | undefined
  let cachedRegistry: Promise<typeof import("./sodium/registry/registry.ts")> | undefined
  const loadRegistry = () => {
    if (dev)
      return dev.ssrLoadModule("/sodium/registry/registry.ts") as Promise<
        typeof import("./sodium/registry/registry.ts")
      >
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
      const version = createHash("sha256").update(process.version)
      for (const file of ["./vite.config.ts", "./pnpm-lock.yaml"]) version.update(await readFile(root(file)))
      highlight = cachedHighlighter(
        resolve(config.cacheDir, "sodium-highlights"),
        version.digest("hex"),
        renderHighlight,
      )
    },
    configureServer(server) {
      dev = server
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
      if (!dev && id === root("./site/lib/catalog-data.ts")) {
        const { registry, projectItem } = await loadRegistry()
        return `export const catalogData=${JSON.stringify(registry.map(projectItem))}`
      }
      if (!id.startsWith(`\0${INDEX}`)) return
      this.addWatchFile(registryFile)
      for (const source of [
        "contracts",
        "graph",
        "definitions/builders",
        "definitions/controls",
        "definitions/showcases",
        "definitions/foundation",
      ])
        this.addWatchFile(root(`./sodium/registry/${source}.ts`))
      this.addWatchFile(variantsFile)
      const { registry, FRAMEWORKS, filesFor, usageFor } = await loadRegistry()
      const { variantsFor, variantPath } = await loadVariants()

      if (id === `\0${PREFIX}examples`) {
        const entries: string[] = []
        for (const item of registry) {
          if (item.type !== "registry:ui") continue
          const add = (id: string, title: string, source: string) => {
            const template = item.layer === "template" ? "template:true," : ""
            const path = JSON.stringify("/sodium/registry/" + source)
            entries.push(`${JSON.stringify(id)}:{title:${JSON.stringify(title)},${template}load:()=>import(${path})}`)
          }
          add(item.name, item.title, `solid/examples/${item.name}.tsx`)
          for (const variant of variantsFor(item.name))
            add(
              item.name + "/" + variant.name,
              item.title + " · " + variant.title,
              variantPath("solid", item.name, variant.name),
            )
        }
        return `export default {${entries.join(",")}}`
      }

      if (id === `\0${INDEX}`) {
        const entries = registry
          .filter((item) => item.type === "registry:ui")
          .flatMap((item) =>
            ["api", ...FRAMEWORKS].map((part) => {
              const key = part + "/" + item.name
              return `${JSON.stringify(key)}: () => import(${JSON.stringify(PREFIX + key)})`
            }),
          )
        return `export default {${entries.join(",")}}`
      }

      const [part, name] = id.slice(`\0${PREFIX}`.length).split("/")
      const item = registry.find((i) => i.name === name)
      if (!item) throw new Error(`No registry item "${name}"`)

      const read = async (path: string) => {
        this.addWatchFile(path)
        return (await readFile(path, "utf8")).trimEnd()
      }
      const parts = item.parts ?? [item.title]

      if (part === "api") {
        const { props, attributes, keyboard, agent } = item
        return `export default ${JSON.stringify({ props, attributes, keyboard, agent })}`
      }
      const framework = FRAMEWORKS.find((f) => f === part)
      if (!framework) throw new Error(`Unknown framework ${part}`)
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
        example = {
          code,
          dependencies: demoDependencies(name, exampleSource, code),
          html: await highlight(code, "tsx", exampleSource),
        }
      }
      const variants = await Promise.all(
        variantsFor(item.name).map(async (variant) => {
          const source = variantPath(framework, item.name, variant.name)
          const code = await read(root(`./sodium/registry/${source}`))
          return {
            ...variant,
            code,
            dependencies: demoDependencies(name, source, code),
            html: await highlight(code, "tsx", source),
          }
        }),
      )
      return `export default ${JSON.stringify({ usage, example, variants, files })}`
    },
  }
}

export default defineConfig({
  plugins: [sodiumDocs(), registryResolver(), solid()],
  resolve: {
    alias: {
      "@/components/ui": registryDirs.solid + "ui",
      "@registry": root("./sodium/registry"),
      "@site": root("./site"),
    },
    dedupe: ["solid-js", "@solidjs/web", "@ui-sdk/core", "@ui-sdk/solid"],
  },
  optimizeDeps: { entries: ["index.html", "preview.html"], exclude: ["@ui-sdk/core"] },
  server: { allowedHosts: [".ts.net"], fs: { deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**"] } },
  build: {
    target: "es2023",
    rolldownOptions: { input: { index: root("./index.html"), preview: root("./preview.html") } },
  },
})
