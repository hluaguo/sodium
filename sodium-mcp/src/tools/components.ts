import { z } from "zod"
import { checkBridge } from "../registry/check.ts"
import { planRecipe, searchRecipes, searchRegistry, unknownItem } from "../registry/discovery.ts"
import { readSource } from "../registry/source.ts"
import { FRAMEWORKS } from "../registry/client.ts"
import { ToolError } from "../util/errors.ts"
import { defineTool } from "./define.ts"

const LIST_LIMIT = 40

export const components = defineTool({
  name: "sodium_components",
  title: "Sodium components",
  description:
    "Search UI, its parts (parts_of) or consumers (uses). Get docs by name. check verifies the open page's bridge.",
  input: z.object({
    query: z.string().optional(),
    recipe: z
      .union([z.boolean(), z.string().trim().min(1).max(120)])
      .optional()
      .describe("True to search, slug for steps."),
    layer: z.enum(["primitive", "component", "block", "template"]).optional(),
    uses: z.string().min(1).optional(),
    direct: z.boolean().optional(),
    parts_of: z.string().min(1).optional(),
    limit: z.number().int().min(1).max(LIST_LIMIT).default(LIST_LIMIT),
    tokens: z.enum(["css", "tailwind"]).optional(),
    name: z.string().optional(),
    source: z.string().min(1).max(250).optional().describe("With name, a file, example or variant/slug."),
    start_line: z.number().int().min(1).optional(),
    lines: z.number().int().min(1).max(240).optional(),
    check: z.boolean().default(false),
    composition: z.string().min(1).optional(),
    scope: z.string().min(1).optional(),
    framework: z.enum(FRAMEWORKS).default("solid"),
    offset: z.number().int().min(0).default(0),
  }),
  annotations: { readOnlyHint: true, openWorldHint: true },
  async run(args, { session, registry }) {
    const recipe = typeof args.recipe === "string" ? args.recipe : undefined
    const searching =
      args.recipe === true ||
      args.query !== undefined ||
      args.layer !== undefined ||
      args.uses !== undefined ||
      args.parts_of !== undefined
    if ([args.name !== undefined, searching, args.check, !!recipe].filter(Boolean).length > 1)
      throw new ToolError("Specify one of search, name, recipe slug or check.")
    if (args.recipe === true && (args.layer || args.parts_of || args.direct))
      throw new ToolError("Search recipes with query or uses. Layer, parts_of and direct apply to registry items.")
    if (args.direct && !args.uses) throw new ToolError("Set uses to the item whose direct consumers you want.")
    if (args.source && !args.name) throw new ToolError("Use source with one item name.")
    if ((args.start_line || args.lines) && !args.source) throw new ToolError("Use start_line and lines with source.")
    if (args.tokens && !recipe) throw new ToolError("Use tokens with a recipe slug.")
    if ((args.composition || args.scope) && !(args.check && args.composition && args.scope))
      throw new ToolError("Specify check=true, composition and scope together.")
    if (args.check)
      return { value: await checkBridge(session.current(), registry, args.framework, args.composition, args.scope) }
    if (recipe) return { value: await planRecipe(registry, args.framework, recipe, args.tokens ?? "css") }
    if (args.name !== undefined) {
      const item = await registry.item(args.framework, args.name)
      if (!item) throw unknownItem(args.name, await registry.index(args.framework))
      if (args.source)
        return { value: await readSource(registry, args.framework, item, args.source, args.start_line, args.lines) }
      const meta = item.meta ?? {}
      return {
        value: {
          name: item.name,
          title: item.title,
          description: item.description,
          layer: meta.layer,
          kind: kindOf(item.type, meta.layer, !!meta.block),
          ...(meta.group ? { group: meta.group } : {}),
          framework: args.framework,
          url: registry.itemUrl(args.framework, item.name),
          ...registry.resources(args.framework, item),
          ...(item.recipes ? { recipes: item.recipes } : {}),
          ...(meta.usage ? { usage: meta.usage } : {}),
          ...(meta.uiSdk?.length ? { uiSdk: meta.uiSdk } : {}),
          ...(meta.snapshot
            ? {
                snapshot: {
                  revision: meta.snapshot.revision,
                  url: registry.baseUrl + meta.snapshot.path,
                  sha256: meta.snapshot.sha256,
                },
                hashes: meta.hashes,
              }
            : {}),
          ...(meta.demos ? { demos: meta.demos } : {}),
          ...(meta.contract ? { contract: meta.contract } : {}),
          ...(meta.agent ? { agent: meta.agent } : {}),
          ...(meta.block ? { block: meta.block } : {}),
          dependencies: item.dependencies ?? [],
          registryDependencies: (item.registryDependencies ?? []).map(registryName),
          files: (item.files ?? []).map((file) => file.target ?? file.path),
        },
      }
    }
    const { items, recipes } = await registry.catalog(args.framework)
    if (args.recipe === true) {
      if (args.uses && !items.some((item) => item.name === args.uses)) throw unknownItem(args.uses, items)
      return { value: { framework: args.framework, ...searchRecipes(recipes, args) } }
    }
    const related =
      args.query?.trim() && !args.layer && !args.uses && !args.parts_of && !args.offset
        ? searchRecipes(recipes, { ...args, limit: Math.min(3, args.limit) }).recipes
        : []
    return {
      value: {
        framework: args.framework,
        ...searchRegistry(items, args),
        ...(related.length ? { recipes: related } : {}),
      },
    }
  },
})

function kindOf(type: string, layer: string | null | undefined, block: boolean) {
  if (type === "registry:lib") return "utility"
  if (type === "registry:style") return "theme"
  if (layer === "component" || layer === "block" || layer === "template") return layer
  return block ? "block" : "component"
}

function registryName(dependency: string) {
  const match = /\/r\/[^/]+\/([^/]+)\.json$/.exec(dependency)
  return match ? match[1] : dependency
}
