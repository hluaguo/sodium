/**
 * Builds the public registry from registry/registry.ts, once per framework:
 *   <out>/r/<framework>/<name>.json   shadcn-compatible item, with file contents
 *   <out>/r/<framework>/<name>.md     Markdown docs for agents
 *   <out>/r/<framework>/registry.json shadcn catalog
 *   <out>/r/<framework>/index.json    compact index with item URLs
 *   <out>/r/<framework>/llms-full.txt every doc in one file
 * and <out>/llms.txt (the index) and <out>/llms-full.txt (both frameworks).
 *
 * <out> is `dist/` in this repository; pass `--out <dir>` (relative to the
 * working directory) to write elsewhere, e.g. a docs site's `public/`.
 * SITE_URL sets the absolute URLs inside prompts and docs.
 */
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises"
import { join, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { componentMarkdown, llmsFullTxt, llmsTxt, registryUrl, type VariantSource } from "../registry/agent-docs.ts"
import { components, dependenciesFor, filesFor, FRAMEWORKS, registry, type Framework } from "../registry/registry.ts"
import { variantPath, variantsFor } from "../registry/variants.ts"
import { generateThemes } from "./generate-themes.ts"

const defaultOrigin = process.argv.includes("--production") ? "https://sodium-ui.dev" : "http://localhost:5173"
const SITE_URL = (process.env.SITE_URL ?? defaultOrigin).replace(/\/$/, "")
const root = new URL("../", import.meta.url)
await generateThemes(root)
const outFlag = process.argv.indexOf("--out")
const out = outFlag > 0 ? pathToFileURL(resolve(process.argv[outFlag + 1]) + "/") : new URL("dist/", root)
const FRAMEWORK_META = { react: "react@19", solid: "solid@2" } as const

const registryDir = fileURLToPath(new URL("r/", out))

async function removeStaleEntries(dir: string, keep: ReadonlySet<string>) {
  for (const entry of await readdir(dir)) {
    if (!keep.has(entry)) await rm(join(dir, entry), { recursive: true, force: true })
  }
}

// Variant sources per framework, for the Markdown docs.
const variantSources = new Map<string, VariantSource[]>()
for (const framework of FRAMEWORKS) {
  for (const item of components) {
    const sources = await Promise.all(
      variantsFor(item.name).map(async (variant) => ({
        title: variant.title,
        code: await readFile(new URL(`registry/${variantPath(framework, item.name, variant.name)}`, root), "utf8"),
      })),
    )
    variantSources.set(`${framework}/${item.name}`, sources)
  }
}
const variantsOf = (framework: Framework) => (name: string) => variantSources.get(`${framework}/${name}`) ?? []

for (const framework of FRAMEWORKS) {
  const out = join(registryDir, framework)
  await mkdir(out, { recursive: true })

  const written = new Set<string>()
  const write = async (name: string, content: string) => {
    await writeFile(join(out, name), content)
    written.add(name)
  }

  const catalogItems = []
  for (const item of registry) {
    const files = await Promise.all(
      filesFor(item, framework).map(async (file) => ({
        path: `registry/${file.path}`,
        type: item.type,
        target: file.target,
        content: await readFile(new URL(`registry/${file.path}`, root), "utf8"),
      })),
    )
    const json = {
      $schema: "https://ui.shadcn.com/schema/registry-item.json",
      name: item.name,
      type: item.type,
      title: item.title,
      description: item.description,
      dependencies: dependenciesFor(item, framework),
      registryDependencies: item.registryDependencies.map((dep) => registryUrl(SITE_URL, framework, dep)),
      files,
      meta: { layer: item.layer, framework: FRAMEWORK_META[framework], agent: item.agent, block: item.block },
    }
    await write(`${item.name}.json`, JSON.stringify(json, null, 2) + "\n")
    if (item.type === "registry:ui")
      await write(
        `${item.name}.md`,
        componentMarkdown(item.name, SITE_URL, framework, variantsOf(framework)(item.name)),
      )
    catalogItems.push({
      name: item.name,
      type: item.type,
      title: item.title,
      description: item.description,
      meta: { layer: item.layer },
      files: files.map(({ path, type, target }) => ({ path, type, target })),
    })
  }

  const catalog = {
    $schema: "https://ui.shadcn.com/schema/registry.json",
    name: `sodium-${framework}`,
    homepage: SITE_URL,
  }
  await write("registry.json", JSON.stringify({ ...catalog, items: catalogItems }, null, 2) + "\n")
  const index = catalogItems.map(({ files, ...item }) => ({
    ...item,
    url: registryUrl(SITE_URL, framework, item.name),
  }))
  await write("index.json", JSON.stringify({ ...catalog, items: index }, null, 2) + "\n")
  await write("llms-full.txt", llmsFullTxt(SITE_URL, framework, variantsOf(framework)))
  await removeStaleEntries(out, written)
}
await removeStaleEntries(registryDir, new Set(FRAMEWORKS))

await writeFile(new URL("llms.txt", out), llmsTxt(SITE_URL))
await writeFile(
  new URL("llms-full.txt", out),
  [
    llmsTxt(SITE_URL),
    ...FRAMEWORKS.flatMap((fw) =>
      components.map((i) => componentMarkdown(i.name, SITE_URL, fw, variantsOf(fw)(i.name))),
    ),
  ].join("\n\n---\n\n"),
)

console.log(
  `registry: ${registry.length} items × ${FRAMEWORKS.join(" + ")} -> ${fileURLToPath(new URL("r", out))} (${SITE_URL})`,
)
