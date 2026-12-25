import { mkdir, readdir, rm, writeFile } from "node:fs/promises"
import { join, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { componentMarkdown, llmsTxt, registryUrl } from "../registry/agent-docs.ts"
import { aliasesFor } from "../registry/keywords.ts"
import { recipes, recipeDocs, recipeHref } from "../registry/recipes.ts"
import { FRAMEWORKS, registry } from "../registry/registry.ts"
import { generateThemes } from "./generate-themes.ts"
import { compileDistribution } from "./distribution.ts"

const defaultOrigin = process.argv.includes("--production") ? "https://sodium-ui.dev" : "http://localhost:5173"
const SITE_URL = (process.env.SITE_URL ?? defaultOrigin).replace(/\/$/, "")
const root = new URL("../", import.meta.url)
await generateThemes(root)
const outFlag = process.argv.indexOf("--out")
const out = outFlag > 0 ? pathToFileURL(resolve(process.argv[outFlag + 1]) + "/") : new URL("dist/", root)
const registryDir = fileURLToPath(new URL("r/", out))

async function removeStaleEntries(dir: string, keep: ReadonlySet<string>) {
  for (const entry of await readdir(dir)) {
    if (!keep.has(entry)) await rm(join(dir, entry), { recursive: true, force: true })
  }
}

const intro = llmsTxt(SITE_URL)
const allDocs = [intro]
const snapshots = join(registryDir, "snapshots")
await mkdir(snapshots, { recursive: true })
const archives = new Set<string>()
for (const framework of FRAMEWORKS) {
  const { items, snapshot, archive } = compileDistribution(framework)
  const filename = snapshot.path.split("/").at(-1)!
  archives.add(filename)
  await writeFile(join(snapshots, filename), archive)
  const dir = join(registryDir, framework)
  await mkdir(dir, { recursive: true })
  const written = new Set<string>()
  const write = async (name: string, content: string) => {
    await writeFile(join(dir, name), content)
    written.add(name)
  }
  const docs = [intro]
  const catalogItems = []
  const index = []
  for (const { demos, ...item } of items) {
    const json = {
      $schema: "https://ui.shadcn.com/schema/registry-item.json",
      ...item,
      registryDependencies: item.registryDependencies.map((dep) => registryUrl(SITE_URL, framework, dep)),
      meta: { ...item.meta, snapshot },
    }
    await write(`${item.name}.json`, JSON.stringify(json, null, 2) + "\n")
    if (demos) {
      const markdown = componentMarkdown(item.name, SITE_URL, framework, demos.variants, demos.example, item.meta.uiSdk)
      docs.push(markdown)
      allDocs.push(markdown)
      await write(`${item.name}.md`, markdown)
    }
    const summary = {
      name: item.name,
      type: item.type,
      title: item.title,
      description: item.description,
      meta: { layer: item.meta.layer },
    }
    catalogItems.push({ ...summary, files: item.files.map(({ path, type, target }) => ({ path, type, target })) })
    const keywords = [...aliasesFor(item.name), ...(item.meta.features ?? [])]
    index.push({
      ...summary,
      meta: {
        ...summary.meta,
        category: item.meta.category,
        group: item.meta.group,
        keywords: keywords.length ? keywords : undefined,
        requires: item.registryDependencies,
        exampleDependencies: demos?.example.dependencies.length ? demos.example.dependencies : undefined,
        variants: demos?.variants.length
          ? demos.variants.map(({ name, title, dependencies }) => ({
              name,
              title,
              dependencies: dependencies.length ? dependencies : undefined,
            }))
          : undefined,
        resources: item.meta.resources,
      },
      url: registryUrl(SITE_URL, framework, item.name),
    })
  }
  const catalog = {
    $schema: "https://ui.shadcn.com/schema/registry.json",
    name: `sodium-${framework}`,
    homepage: SITE_URL,
  }
  await write("registry.json", JSON.stringify({ ...catalog, items: catalogItems }, null, 2) + "\n")
  const guides = recipes.map((recipe) => ({
    slug: recipe.slug,
    title: recipe.title,
    group: recipe.group,
    summary: recipe.summary,
    keywords: recipe.keywords,
    example: recipe.example,
    parts: recipe.parts,
    tryIt: recipe.tryIt,
    steps: recipe.steps.map(([title, body]) => ({ title, body })),
    page: recipeHref(recipe),
    docs: recipeDocs(recipe),
  }))
  const components = {
    $schema: "https://ui.shadcn.com/schema.json",
    style: "new-york",
    rsc: framework === "react",
    tsx: true,
    tailwind: { css: "src/App.css", baseColor: "neutral" },
    aliases: { components: "@/components", utils: "@/lib/utils" },
    registries: { "@sodium": `${SITE_URL}/r/${framework}/{name}.json` },
  }
  await write("components.json", JSON.stringify(components, null, 2) + "\n")
  await write("index.json", JSON.stringify({ ...catalog, snapshot, items: index, recipes: guides }, null, 2) + "\n")
  await write("llms-full.txt", docs.join("\n\n---\n\n"))
  await removeStaleEntries(dir, written)
}
await removeStaleEntries(snapshots, archives)
await removeStaleEntries(registryDir, new Set([...FRAMEWORKS, "snapshots"]))
await writeFile(new URL("llms.txt", out), intro)
await writeFile(new URL("llms-full.txt", out), allDocs.join("\n\n---\n\n"))
console.log(`registry: ${registry.length} items × ${FRAMEWORKS.join(" + ")} -> ${registryDir} (${SITE_URL})`)
