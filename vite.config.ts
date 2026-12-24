import { execFile } from "node:child_process"
import { createHash } from "node:crypto"
import { mkdir, readFile, realpath, writeFile } from "node:fs/promises"
import { extname, relative, resolve, sep } from "node:path"
import { fileURLToPath } from "node:url"
import { promisify } from "node:util"
import solid from "@solidjs/vite-plugin"
import { createHighlighter, type Highlighter } from "shiki"
import { defineConfig, type Connect, type Plugin, type ViteDevServer } from "vite"
import { demoDependencies, sdkControls } from "./sodium/scripts/demos.ts"
import { demoSteps } from "./sodium/registry/scenarios.ts"
import { cachedHighlighter } from "./scripts/highlight-cache.ts"
import { routeFiles } from "./scripts/route-entries.ts"
import { frameFor } from "./site/lib/library-pairs.ts"
import type { Campaign, Piece } from "./site/lib/library-index.ts"
import { registryResolver, registryDirs } from "./sodium/scripts/registry-resolver.ts"

const root = (path: string) => fileURLToPath(new URL(path, import.meta.url))

function sodiumFrames(): Plugin {
  const redirect: Connect.NextHandleFunction = (req, res, next) => {
    if (!req.url || !/^\/frames(?:\?|$)/.test(req.url)) return next()
    res.writeHead(308, { Location: req.url.replace("/frames", "/frames/") }).end()
  }
  const assets = async () => {
    const { stdout } = await promisify(execFile)(process.execPath, [root("./scripts/frames-assets.mjs")], {
      maxBuffer: 64 * 1024 * 1024,
    })
    return new Map(
      (JSON.parse(stdout) as [string, string, BufferEncoding?][]).map(([path, source, encoding]) => [
        path,
        encoding ? Buffer.from(source, encoding) : source,
      ]),
    )
  }
  let files: ReturnType<typeof assets> | undefined
  const catalog = () => (files ??= assets())
  const moduleId = "virtual:sodium-library"
  const filmsId = "virtual:sodium-films"
  const pagesId = root("./site/lib/frame-data.ts")
  const frames = async () =>
    JSON.parse(String((await catalog()).get("frames/registry.json"))) as { pieces: Piece[]; films: Campaign[] }
  return {
    name: "sodium:frames",
    resolveId(id) {
      if (id === moduleId || id === filmsId) return "\0" + id
    },
    async load(id) {
      if (id === "\0" + moduleId) {
        const { pieces, films } = await frames()
        const facts = pieces.map(({ duration, tags, media, model, backbone }) => ({
          duration,
          tags,
          media,
          model: model && true,
          backbone: backbone && {
            marks: Object.fromEntries(Object.keys(backbone.marks ?? {}).map((name) => [name, 0])),
          },
        }))
        const campaigns = films.map(({ id, name, description }) => ({ id, name, description }))
        return `import { framePages } from "/site/lib/frame-data.ts"
import { libraryIndex } from "/site/lib/library-index.ts"
const facts = ${JSON.stringify(facts)}
export default libraryIndex(framePages.map((page, i) => ({ ...page, ...facts[i] })), ${JSON.stringify(campaigns)})`
      }
      if (id === pagesId) {
        const { pieces } = await frames()
        const pages = pieces.map(({ id, name, description, layer }) => ({ id, name, description, layer }))
        return `export const framePages=${JSON.stringify(pages)}`
      }
      if (id === "\0" + filmsId) {
        const films = Array.from(new Set(frameFor.values()), (film) => {
          const path = JSON.stringify(`/frames/kit/motions/${film}.ts`)
          return `${JSON.stringify(film)}:()=>import(${path}).then((module)=>module.default)`
        })
        return `export default {${films.join(",")}}`
      }
    },
    configureServer(server) {
      const kit = root("./frames/kit/")
      server.watcher.on("all", (_, path) => {
        if (
          path.startsWith(kit) ||
          path.startsWith(root("./sodium/registry/")) ||
          path.startsWith(root("./site/lib/library-"))
        ) {
          files = undefined
          const mod = server.environments.client.moduleGraph.getModuleById("\0" + moduleId)
          if (mod) server.environments.client.moduleGraph.invalidateModule(mod)
        }
      })
      server.middlewares.use(redirect)
      server.middlewares.use(async (req, res, next) => {
        if (!req.url || (req.method !== "GET" && req.method !== "HEAD")) return next()
        const [path, query] = req.url.split("?", 2)
        if (path === "/frames/" || path === "/frames/index.html") {
          req.url = "/index.html" + (query ? "?" + query : "")
          return next()
        }
        if (
          (path !== "/library.json" &&
            !/^\/frames\/(?:registry|kit\/films\/[a-z0-9-]+|cli\/[a-z0-9]+)\.(?:json|webp|png|woff2)$/.test(path)) ||
          new URLSearchParams(query).has("import")
        )
          return next()
        try {
          const source = (await catalog()).get(path.slice(1))
          if (!source) return next()
          res.writeHead(200, {
            "Content-Type": path.endsWith(".json") ? "application/json; charset=utf-8" : "application/octet-stream",
            "Cache-Control": "no-cache",
          })
          res.end(req.method === "HEAD" ? undefined : source)
        } catch (error) {
          files = undefined
          next(error)
        }
      })
    },
    configurePreviewServer(server) {
      server.middlewares.use(redirect)
    },
    async generateBundle() {
      for (const [path, source] of await catalog()) {
        this.emitFile({ type: "asset", fileName: path, source })
      }
    },
  }
}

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
  let cacheDir = root("./node_modules/.vite")
  return {
    name: "sodium:docs",
    async configResolved(config) {
      cacheDir = config.cacheDir
      if (config.command !== "build") return
      const version = createHash("sha256").update(process.version)
      for (const file of ["./vite.config.ts", "./pnpm-lock.yaml"]) version.update(await readFile(root(file)))
      highlight = cachedHighlighter(
        resolve(config.cacheDir, "sodium-highlights"),
        version.digest("hex"),
        renderHighlight,
      )
    },
    async generateBundle(_options, bundle) {
      const repoRoot = root(".")
      const chunks: Record<string, { file: string; imports: string[]; css: string[] }> = {}
      const byFile: Record<string, { imports: string[]; css: string[] }> = {}
      const fonts: Record<string, string> = {}
      for (const output of Object.values(bundle)) {
        if (output.type === "asset") {
          if (output.fileName.endsWith(".woff2")) {
            const base = output.fileName.split("/").pop()!
            if (base.startsWith("archivo-latin-wght-normal-")) fonts.archivo = "/" + output.fileName
            else if (base.startsWith("inter-latin-wght-normal-")) fonts.inter = "/" + output.fileName
            else if (base.startsWith("geist-latin-wght-normal-")) fonts.geist = "/" + output.fileName
          }
          continue
        }
        const css = [...(output.viteMetadata?.importedCss ?? [])].map((file) => "/" + file)
        const imports = output.imports.map((file) => "/" + file)
        byFile["/" + output.fileName] = { imports, css }
        const facade = output.facadeModuleId
        if (!facade) continue
        let key: string | undefined
        if (facade.startsWith(`\0${PREFIX}api/`)) key = `api/${facade.slice(`\0${PREFIX}api/`.length)}`
        else {
          const rel = relative(repoRoot, facade).replaceAll("\\", "/")
          if (routeFiles.has(rel)) key = rel
        }
        if (key) chunks[key] = { file: "/" + output.fileName, imports, css }
      }
      await mkdir(cacheDir, { recursive: true })
      await writeFile(resolve(cacheDir, "route-manifest.json"), JSON.stringify({ chunks, byFile, fonts }))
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
  plugins: [sodiumDocs(), sodiumFrames(), registryResolver(), solid()],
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
    rolldownOptions: {
      input: { index: root("./index.html"), preview: root("./preview.html") },
      output: {
        codeSplitting: {
          includeDependenciesRecursively: false,
          groups: [
            {
              name: "solid-runtime",
              test: /[\\/]node_modules[\\/](?:solid-js|@solidjs[\\/]web)[\\/]/,
              priority: 50,
            },
            {
              name: "ui-sdk-shell",
              test: /[\\/]node_modules[\\/]@ui-sdk[\\/]/,
              tags: ["$initial"],
              priority: 40,
            },
            {
              name: "shell",
              tags: ["$initial"],
              test(id) {
                if (id.includes("virtual:sodium-docs")) return false
                if (id.includes("/site/preview") || id.includes("/site/lib/desktop-preview")) return false
                if (id.includes("/site/lib/theme-settings") || id.includes("/site/lib/playground-settings"))
                  return false
                return (
                  id.includes("/site/lib/") ||
                  id.includes("/site/router") ||
                  id.includes("/frames/kit/library/saved") ||
                  id.includes("/site/agent") ||
                  id.includes("/skills/registry") ||
                  id.includes("/sodium/registry/solid/") ||
                  id.includes("/sodium/registry/shared/") ||
                  id.includes("/sodium/registry/groups") ||
                  id.includes("/sodium/registry/graph") ||
                  id.includes("/sodium/registry/contracts") ||
                  id.includes("/sodium/registry/recipes")
                )
              },
              priority: 30,
            },
            {
              name: "ui-sdk-shared",
              test: /[\\/]node_modules[\\/]@ui-sdk[\\/]/,
              minShareCount: 2,
              entriesAware: true,
              entriesAwareMergeThreshold: 0,
              priority: 20,
            },
          ],
        },
      },
    },
  },
})
