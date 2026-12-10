/** Sodium's registry: what each component's agent bridge offers, and a check of the running page. */
import { z } from "zod"
import { checkBridge } from "../registry/check.ts"
import { FRAMEWORKS, type IndexItem } from "../registry/client.ts"
import { ToolError } from "../util/errors.ts"
import { defineTool } from "./define.ts"

const LIST_LIMIT = 40

export const components = defineTool({
  name: "sodium_components",
  title: "Sodium components",
  description:
    "Look up Sodium's registry. With query, list matching registry items; with name, return one item's " +
    "bridge actions and reads, dependencies, files and docs. Install items with the shadcn CLI from the item URL. " +
    "check=true compares the open page's live ui-sdk bridge with the registry and reports components missing actions. " +
    "Match framework to the project.",
  input: z.object({
    query: z
      .string()
      .optional()
      .describe("Case-insensitive words matched against names, titles, descriptions and composition layers."),
    name: z.string().optional().describe('One registry item name, e.g. "dialog".'),
    check: z.boolean().default(false),
    framework: z.enum(FRAMEWORKS).default("solid"),
    offset: z.number().int().min(0).default(0),
  }),
  annotations: { readOnlyHint: true, openWorldHint: true },
  async run(args, { session, registry }) {
    if ([args.name !== undefined, args.query !== undefined, args.check].filter(Boolean).length > 1) {
      throw new ToolError("Specify one of query, name or check.")
    }
    if (args.check) return { value: await checkBridge(session.current(), registry, args.framework) }
    if (args.name !== undefined) {
      const item = await registry.item(args.framework, args.name)
      if (!item) {
        const names = (await registry.index(args.framework)).map((entry) => entry.name)
        const close = names.filter((name) => name.includes(args.name!) || args.name!.includes(name)).slice(0, 8)
        throw new ToolError(`No registry item named '${args.name}'.`, close.length ? { didYouMean: close } : {})
      }
      const meta = item.meta ?? {}
      return {
        value: {
          name: item.name,
          title: item.title,
          description: item.description,
          layer: meta.layer,
          kind: kindOf(item.type, !!meta.block),
          framework: args.framework,
          url: registry.itemUrl(args.framework, item.name),
          docs: item.type === "registry:lib" ? null : registry.docsUrl(args.framework, item.name),
          page: registry.pageUrl(item),
          ...(meta.agent ? { agent: meta.agent } : {}),
          ...(meta.block ? { block: meta.block } : {}),
          dependencies: item.dependencies ?? [],
          registryDependencies: (item.registryDependencies ?? []).map(registryName),
          files: (item.files ?? []).map((file) => file.target ?? file.path),
        },
      }
    }
    const words = (args.query ?? "").toLowerCase().split(/\s+/).filter(Boolean)
    const items = await registry.index(args.framework)
    const matches = items.filter((item) => {
      const text = [item.name, item.title, item.description, item.meta?.layer].join(" ").toLowerCase()
      return words.every((word) => text.includes(word))
    })
    const page = matches.slice(args.offset, args.offset + LIST_LIMIT)
    const next = args.offset + page.length
    return {
      value: {
        framework: args.framework,
        total: matches.length,
        items: page.map((item: IndexItem) => ({
          name: item.name,
          title: item.title,
          description: item.description,
          layer: item.meta?.layer,
        })),
        nextOffset: next < matches.length ? next : null,
      },
    }
  },
})

function kindOf(type: string, block: boolean) {
  if (type === "registry:lib") return "utility"
  if (type === "registry:style") return "theme"
  return block ? "block" : "component"
}

/** Registry dependencies are absolute item URLs; the name is enough to look one up. */
function registryName(dependency: string) {
  const match = /\/r\/[^/]+\/([^/]+)\.json$/.exec(dependency)
  return match ? match[1] : dependency
}
