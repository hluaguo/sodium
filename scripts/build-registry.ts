/**
 * Builds the public registry from registry/registry.ts:
 *   public/r/<name>.json   shadcn-compatible item, with file contents
 *   public/r/<name>.md     Markdown docs for agents
 *   public/r/index.json    every item
 *   public/llms.txt, public/llms-full.txt
 *
 * SITE_URL sets the absolute URLs inside prompts and docs.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { componentMarkdown, llmsFullTxt, llmsTxt } from "../registry/agent-docs.ts"
import { registry } from "../registry/registry.ts"

const SITE_URL = (process.env.SITE_URL ?? "http://localhost:5173").replace(/\/$/, "")
const root = new URL("../", import.meta.url)
const out = new URL("public/r/", root)

await mkdir(out, { recursive: true })

const index = []
for (const item of registry) {
  const files = await Promise.all(
    item.files.map(async (file) => ({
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
    dependencies: item.dependencies,
    registryDependencies: item.registryDependencies.map((dep) => `${SITE_URL}/r/${dep}.json`),
    files,
    meta: { framework: "solid@2", agent: item.agent },
  }
  await writeFile(new URL(`${item.name}.json`, out), JSON.stringify(json, null, 2) + "\n")
  if (item.type === "registry:ui") await writeFile(new URL(`${item.name}.md`, out), componentMarkdown(item.name, SITE_URL))
  index.push({ name: item.name, type: item.type, title: item.title, description: item.description, url: `${SITE_URL}/r/${item.name}.json` })
}

await writeFile(
  new URL("index.json", out),
  JSON.stringify({ $schema: "https://ui.shadcn.com/schema/registry.json", name: "sodium", homepage: SITE_URL, items: index }, null, 2) + "\n",
)
await writeFile(new URL("public/llms.txt", root), llmsTxt(SITE_URL))
await writeFile(new URL("public/llms-full.txt", root), llmsFullTxt(SITE_URL))

console.log(`registry: ${registry.length} items -> public/r (${SITE_URL})`)
