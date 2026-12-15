import { createHash } from "node:crypto"
import { readFile, realpath } from "node:fs/promises"
import { extname, resolve, sep } from "node:path"
import { fileURLToPath } from "node:url"
import solid from "@solidjs/vite-plugin"
import { createHighlighter, type Highlighter } from "shiki"
import { defineConfig, type Plugin, type ViteDevServer } from "vite"
import { demoDependencies, sdkControls } from "./sodium/scripts/demos.ts"
import { demoSteps } from "./sodium/registry/scenarios.ts"
import { cachedHighlighter } from "./scripts/highlight-cache.ts"
import { registryResolver, registryDirs } from "./sodium/scripts/registry-resolver.ts"

const root = (path: string) => fileURLToPath(new URL(path, import.meta.url))

let highlighter: Promise<Highlighter> | undefined
async function renderHighlight(code: string, lang: "tsx" | "css") {
  const themes = { light: "github-light", dark: "github-dark" }
  highlighter ??= createHighlighter({ themes: Object.values(themes), langs: ["tsx", "css"] })
  const shiki = await highlighter
  const { tokens } = shiki.codeToTokens(code, { lang, themes, defaultColor: false })
  const palette = [[shiki.getTheme(themes.light).fg.toLowerCase(), shiki.getTheme(themes.dark).fg.toLowerCase()]]
  const spans: [gap: number, length: number, color: number][] = []
  let cursor = 0
  for (const line of tokens) {
    for (const { content, offset, htmlStyle } of line) {
      if (!htmlStyle || !content.trim()) continue
      const light = htmlStyle["--shiki-light"]?.toLowerCase()
      const dark = htmlStyle["--shiki-dark"]?.toLowerCase()
      if (!light || !dark) continue
      let color = palette.findIndex(([a, b]) => a === light && b === dark)
      if (color === 0) continue
      if (color < 0) color = palette.push([light, dark]) - 1
      const last = spans.at(-1)
      if (last && last[2] === color && offset === cursor) last[1] += content.length
      else spans.push([offset - cursor, content.length, color])
      cursor = offset + content.length
    }
  }
  return JSON.stringify({ palette, spans })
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
        "groups",
        "definitions/builders",
        "definitions/controls",
        "definitions/showcases",
        "definitions/foundation",
      ])
        this.addWatchFile(root(`./sodium/registry/${source}.ts`))
      this.addWatchFile(variantsFile)
      const { registry, FRAMEWORKS, filesFor, examplePath } = await loadRegistry()
      const { variantsFor, variantPath } = await loadVariants()

      if (id === `\0${PREFIX}examples`) {
        const entries: string[] = []
        for (const item of registry) {
          if (item.type !== "registry:ui") continue
          const add = (id: string, title: string, source: string) => {
            const meta = JSON.stringify({
              title,
              template: item.layer === "template" || undefined,
              viewport: item.viewport,
            })
            const path = JSON.stringify("/sodium/registry/" + source)
            entries.push(`${JSON.stringify(id)}:{...${meta},load:()=>import(${path})}`)
          }
          add(item.name, item.title, examplePath(item, "solid"))
          for (const variant of variantsFor(item.name))
            add(
              item.name + "/" + variant.name,
              item.title + " · " + variant.title,
              variantPath("solid", item.name, variant.name),
            )
        }
        return `export default {${entries.join(",")}}`
      }

      const lazy = (key: string) => `() => import(${JSON.stringify(PREFIX + key)})`
      if (id === `\0${INDEX}`) {
        const entries = registry
          .filter((item) => item.type === "registry:ui" || item.layer === "primitive")
          .map(({ name }) => `${JSON.stringify(name)}:${lazy("api/" + name)}`)
        return `export default {${entries.join(",")}}`
      }

      const [part, name, ...segments] = id.slice(`\0${PREFIX}`.length).split("/")
      const item = registry.find((i) => i.name === name)
      if (!item) throw new Error(`No registry item "${name}"`)

      const sources = new Map<string, boolean>()
      const source = (path: string, demo = false) => {
        const key = path + ".js"
        sources.set(key, demo)
        return lazy(`source/${name}/${key}`)
      }
      const frameworks = FRAMEWORKS.map((framework) => {
        const files = filesFor(item, framework).map(
          ({ path, target }) => `{target:${JSON.stringify(target)},load:${source(path)}}`,
        )
        const example = item.layer ? source(examplePath(item, framework), true) : "null"
        const variants = variantsFor(name).map(
          ({ name: variant }) => `${JSON.stringify(variant)}:${source(variantPath(framework, name, variant), true)}`,
        )
        const uiSdk = part === "api" ? sdkControls(item, framework) : []
        return `${framework}:{example:${example},variants:{${variants.join(",")}},files:[${files.join(",")}],uiSdk:${JSON.stringify(uiSdk)}}`
      })
      if (part === "api") {
        this.addWatchFile(root("./sodium/registry/scenarios.ts"))
        for (const files of Object.values(item.implementations ?? {}))
          for (const file of files) this.addWatchFile(root("./sodium/registry/" + file.path))
        const { props, attributes, keyboard, agent, parts, usage, usageReact } = item
        const api = { props, attributes, keyboard, agent, parts, usage, usageReact, steps: demoSteps(item) }
        return `export default {...${JSON.stringify(api)},sources:{${frameworks.join(",")}}}`
      }
      const key = segments.join("/")
      if (part !== "source" || !sources.has(key)) throw new Error(`Unknown source for ${name}`)
      const path = key.slice(0, -3)
      const file = root(`./sodium/registry/${path}`)
      this.addWatchFile(file)
      const code = (await readFile(file, "utf8")).trimEnd()
      const lang = path.endsWith(".css") ? "css" : "tsx"
      const syntax = await highlight(code, lang, path)
      const dependencies = sources.get(key) ? demoDependencies(name, path, code) : []
      return `export default {code:${JSON.stringify(code)},dependencies:${JSON.stringify(dependencies)},syntax:${syntax}}`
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
