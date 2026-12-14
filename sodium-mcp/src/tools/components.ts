import { z } from "zod"
import { checkBridge } from "../registry/check.ts"
import { planStarter, searchRegistry, unknownItem } from "../registry/discovery.ts"
import { readSource } from "../registry/source.ts"
import { FRAMEWORKS } from "../registry/client.ts"
import { ToolError } from "../util/errors.ts"
import { defineTool } from "./define.ts"

const LIST_LIMIT = 40

export const components = defineTool({
  name: "sodium_components",
  title: "Sodium components",
  description:
    "Find Sodium UI by query, layer, or uses (a dependency). Request name for docs, primitive usage, actions, files and install details. " +
    "With name, pass source to read one file, example or variant. " +
    "Pass starter with item or item/variant names for a project and dependency order. Add page to compose a responsive layout and get a live preview. " +
    "check=true compares the open page's live ui-sdk bridge with the registry and reports components missing actions. " +
    "Use composition and scope with check to verify delegated actions. Match framework to the project.",
  input: z.object({
    query: z.string().optional().describe("Search names, descriptions, groups, features, aliases and variants."),
    layer: z.enum(["primitive", "component", "block", "template"]).optional(),
    uses: z
      .string()
      .min(1)
      .optional()
      .describe("Find items that depend on this name, directly or through another item."),
    limit: z.number().int().min(1).max(LIST_LIMIT).default(LIST_LIMIT),
    starter: z
      .array(z.string().min(1).max(120))
      .min(1)
      .max(20)
      .optional()
      .describe('UI examples to combine, e.g. ["dialog", "button/with-icon"].'),
    tokens: z.enum(["css", "tailwind"]).optional().describe("Starter token system. Defaults to CSS."),
    format: z
      .enum(["vite", "source"])
      .optional()
      .describe("Starter ZIP for a new Vite app (default) or an existing app."),
    page: z
      .strictObject({
        heading: z.string().max(80).optional(),
        spans: z
          .array(z.literal([4, 6, 8, 12]))
          .min(1)
          .max(20)
          .optional()
          .describe("Columns per unique example, out of 12. Defaults to full width."),
        gap: z.literal([12, 24, 40]).optional().describe("Section spacing in pixels. Default 24."),
      })
      .optional()
      .describe("With starter, arrange examples on one page. An empty object stacks them."),
    name: z.string().optional().describe('One registry item name, e.g. "dialog".'),
    source: z
      .string()
      .min(1)
      .max(250)
      .optional()
      .describe('With name: a listed file path or basename, "example", or "variant/with-icon".'),
    start_line: z
      .number()
      .int()
      .min(1)
      .optional()
      .describe("First source line, starting at 1. Continue with nextLine."),
    lines: z
      .number()
      .int()
      .min(1)
      .max(240)
      .optional()
      .describe("Source lines to read, default 80. Up to 12,000 characters per response."),
    check: z.boolean().default(false),
    composition: z.string().min(1).optional().describe("With check, verify a named composite item inside scope."),
    scope: z
      .string()
      .min(1)
      .optional()
      .describe("CSS selector for one composition root. Requires window.sodiumElementOf."),
    framework: z.enum(FRAMEWORKS).default("solid"),
    offset: z.number().int().min(0).default(0),
  }),
  annotations: { readOnlyHint: true, openWorldHint: true },
  async run(args, { session, registry }) {
    const searching = args.query !== undefined || args.layer !== undefined || args.uses !== undefined
    if ([args.name !== undefined, searching, args.check, !!args.starter].filter(Boolean).length > 1)
      throw new ToolError("Specify one of search (query, layer, uses), name, starter or check.")
    if (args.source && !args.name) throw new ToolError("Use source with one item name.")
    if ((args.start_line || args.lines) && !args.source) throw new ToolError("Use start_line and lines with source.")
    if (args.tokens && !args.starter) throw new ToolError("Use tokens with starter.")
    if ((args.page || args.format) && !args.starter) throw new ToolError("Use page and format with starter.")
    if ((args.composition || args.scope) && !(args.check && args.composition && args.scope))
      throw new ToolError("Specify check=true, composition and scope together.")
    if (args.check)
      return { value: await checkBridge(session.current(), registry, args.framework, args.composition, args.scope) }
    if (args.starter)
      return {
        value: await planStarter(registry, args.framework, args.starter, args.tokens ?? "css", args.page, args.format),
      }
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
          kind: meta.layer === "template" ? "template" : kindOf(item.type, !!meta.block),
          framework: args.framework,
          url: registry.itemUrl(args.framework, item.name),
          ...registry.resources(args.framework, item),
          ...(meta.usage ? { usage: meta.usage } : {}),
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
    const items = await registry.index(args.framework)
    return { value: { framework: args.framework, ...searchRegistry(items, args) } }
  },
})

function kindOf(type: string, block: boolean) {
  if (type === "registry:lib") return "utility"
  if (type === "registry:style") return "theme"
  return block ? "block" : "component"
}

function registryName(dependency: string) {
  const match = /\/r\/[^/]+\/([^/]+)\.json$/.exec(dependency)
  return match ? match[1] : dependency
}
