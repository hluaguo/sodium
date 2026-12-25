import { groups } from "./groups.ts"
import { demoSteps } from "./scenarios.ts"
import { recipes, recipeDocs, recipesFor } from "./recipes.ts"
import { primitiveNote } from "./primitive-notes.ts"
import { agentContract } from "./agents.ts"
import {
  groupOf,
  dependenciesFor,
  filesFor,
  FRAMEWORK_INFO,
  FRAMEWORKS,
  getItem,
  itemHref,
  installItems,
  registry,
  REGISTRY_LAYERS,
  partsOf,
  usedBy,
  resolveDependencies,
  previewHref,
  TOKEN_SYSTEM_INFO,
  TOKEN_SYSTEMS,
  usageFor,
  type Framework,
  type RegistryItem,
  type SdkControl,
} from "./registry.ts"

const fence = (lang: string, code: string) => "```" + lang + "\n" + code + "\n```"

const NAME_RULE =
  "Give every control an accessible name (`<label>`, `aria-label`, or a Label part) so people and agents can find it."
const TOKEN_RULE =
  "Use one theme per project. Plain CSS uses `theme` and --sd-* custom properties. Tailwind v4 uses `theme-tailwind`, which maps the same properties with CSS-first `@theme inline` and declares `@layer ui-sdk, theme, base, sodium, components, utilities;`."
const DESIGN_RULE =
  "Use Sodium’s design principles. Prefer familiar controls, concise labels, accessible names and feedback in place. Reveal secondary details on demand. Keep surfaces flat and monochrome, reserve color for status, and use a 4px spacing grid. Animate transforms and opacity with viewport-scaled tokens. Limit reduced motion to a 150ms fade."

export const RULES: Record<Framework, string[]> = {
  react: [
    'This is React 19. Sodium files start with "use client", so they work in the Next.js App Router as client components.',
    "Change handlers are ui-sdk's, not DOM events: `onCheckedChange`, `onValueChange`, `onOpenChange`, each called with the new value first.",
    "Style with Sodium's `variant`/`size` props, `className`, and `data-*` state attributes.",
    TOKEN_RULE,
    NAME_RULE,
    DESIGN_RULE,
  ],
  solid: [
    "This is Solid 2, not React and not Solid 1. Use `class`, not `className`.",
    "Never destructure props; read `props.x` so it stays reactive. Use `omit`/`merge` from solid-js (not splitProps/mergeProps).",
    "Pass values, not accessors: `<Switch checked={on()} />`.",
    "Lists use `<For each={...}>`. Imports: `solid-js` for reactivity, `@solidjs/web` for render/Portal.",
    TOKEN_RULE,
    NAME_RULE,
    DESIGN_RULE,
  ],
}

import { registryUrl } from "./graph.ts"
export { registryUrl } from "./graph.ts"
export { installPrompt } from "./registry.ts"
function importLine(item: RegistryItem) {
  return `import { ${(item.parts ?? [item.title]).join(", ")} } from "@/components/ui/${item.name}"`
}

type VariantSource = { name?: string; title: string; code: string; dependencies: string[] }

function layerTitle(layer: string) {
  return layer[0].toUpperCase() + layer.slice(1) + "s"
}

function compositionDocs(item: RegistryItem, siteUrl: string, framework: Framework, uiSdk: SdkControl[]) {
  const entries = (label: string, links: RegistryItem[], options: { limit?: number; controls?: SdkControl[] } = {}) => {
    const { limit = links.length, controls = [] } = options
    if (!links.length && !controls.length) return []
    const page = itemHref(item) + (item.layer === "primitive" ? "" : "#parts")
    const lines = REGISTRY_LAYERS.toReversed().flatMap((layer) => {
      const matches = links.filter((link) => link.layer === layer)
      if (!matches.length) return []
      const examples = matches
        .slice(0, limit)
        .map((link) => `[${link.title}](${registryUrl(siteUrl, framework, link.name, "md")})`)
      if (matches.length > limit) examples.push(`[${matches.length - limit} more](${siteUrl}${page})`)
      return [`- ${layerTitle(layer)} · ${examples.join(", ")}`]
    })
    if (controls.length)
      lines.push("- UI SDK · " + controls.map((control) => `[\`${control.module}\`](${control.docs})`).join(", "))
    return [`## ${label}`, "", ...lines, ""]
  }
  return [
    ...entries("Built from", partsOf(item.name), { controls: uiSdk }),
    ...entries("Used by", usedBy(item.name), { limit: 6 }),
  ]
}

export function componentMarkdown(
  name: string,
  siteUrl: string,
  framework: Framework,
  variants: VariantSource[] = [],
  example?: VariantSource,
  uiSdk: SdkControl[] = [],
): string {
  const item = getItem(name)
  if (!item) throw new Error(`Unknown registry item: ${name}`)
  const related = recipesFor(name)
  const guides = related.length
    ? ["## Recipes", "", ...related.map((recipe) => `- [${recipe.title}](${siteUrl}${recipeDocs(recipe)})`), ""]
    : []
  if (item.layer === "primitive") {
    if (!example) throw new Error(`Missing TypeScript example for ${name}`)
    const items = installItems(name, "css", example.dependencies)
    const packages = [...new Set(items.flatMap((dep) => dependenciesFor(dep, framework)))]
    const note = primitiveNote(name)
    return [
      `# ${item.title}`,
      "",
      item.description,
      "",
      `[TypeScript primitive](${siteUrl}${itemHref(item)}) · MIT · Same source for React and Solid.`,
      "",
      ...guides,
      "## Install",
      "",
      "Write each registry file to its target path in the following order. Resolve `@/` to `src/` or adjust the example import.",
      "",
      ...items.map((dep) => `- [${dep.title}](${registryUrl(siteUrl, framework, dep.name)})`),
      "",
      ...(packages.length ? [fence("sh", "npm install " + packages.join(" ")), ""] : []),
      ...(items.some((dep) => dep.name === "theme")
        ? [
            `Import \`${TOKEN_SYSTEM_INFO.css.stylesheet}\` once. For Tailwind v4 use [theme-tailwind](${registryUrl(siteUrl, framework, "theme-tailwind")}) instead.`,
            "",
          ]
        : []),
      "## Usage",
      "",
      fence("ts", example.code.trimEnd()),
      "",
      ...(note ? [note, ""] : []),
      ...compositionDocs(item, siteUrl, framework, uiSdk),
    ].join("\n")
  }
  const info = FRAMEWORK_INFO[framework]
  const other = FRAMEWORKS.find((f) => f !== framework)!
  const out = [`# ${item.title} (${info.label})`, "", item.description, ""]
  if (item.layer) out.push(`Composition layer: ${item.layer}`, "")
  out.push(`Also for ${FRAMEWORK_INFO[other].label}: ${registryUrl(siteUrl, other, item.name, "md")}`, "")
  if (item.features?.length) {
    out.push(
      item.layer === "template"
        ? "## Page template"
        : item.layer === "component"
          ? "## Component"
          : "## Application block",
      "",
      `MIT-licensed · ${groupOf(item)}`,
      "",
      ...item.features.map((feature) => `- ${feature}`),
      "",
    )
  }

  out.push(
    "## Install",
    "",
    `Follow the [shared ${info.label} setup](${siteUrl}/llms.txt) once per project. Fetch these registry items in order and write each file to its target path:`,
    "",
    ...resolveDependencies(name).map((dep) => `- [${dep.title}](${registryUrl(siteUrl, framework, dep.name)})`),
    "",
    `Tailwind v4 projects can install [theme-tailwind](${registryUrl(siteUrl, framework, "theme-tailwind")}) in place of \`theme\`.`,
    "",
  )

  const usage = usageFor(item, framework)
  if (usage) out.push("## Usage", "", fence("tsx", `${importLine(item)}\n\n${usage}`), "")

  function demoSource(demo: VariantSource) {
    const id = demo.name && demo.name !== "example" ? name + "/" + demo.name : name
    const extra = installItems(name, "css", demo.dependencies).filter((dep) => !resolveDependencies(name).includes(dep))
    return [
      `[Open standalone preview](${siteUrl}${previewHref(id)})`,
      "",
      ...(extra.length
        ? [
            "Also install these items for this example, in order.",
            "",
            ...extra.map((dep) => `- [${dep.title}](${registryUrl(siteUrl, framework, dep.name)})`),
            "",
          ]
        : []),
      fence("tsx", demo.code.trimEnd()),
      "",
    ]
  }
  if (example) out.push("## Complete example", "", ...demoSource(example))
  if (variants.length) {
    out.push("## Variants", "", "Complete examples of other configurations. Each is a whole file you can adapt.", "")
    for (const variant of variants) out.push(`### ${variant.title}`, "", ...demoSource(variant))
  }

  out.push(...guides)
  if (item.props?.length) {
    out.push("## Props", "", "| Prop | Part | Type | Default | Description |", "| --- | --- | --- | --- | --- |")
    for (const p of item.props) {
      out.push(
        `| \`${p.name}\` | ${p.part ?? item.title} | \`${p.type.replaceAll("|", "\\|")}\` | ${p.default ? `\`${p.default}\`` : ""} | ${p.description} |`,
      )
    }
    out.push("")
    if (item.layer === "block")
      out.push(
        "Supply application data and callbacks through these props. The examples use fictional local fixtures; no backend is bundled.",
        "",
      )
  }

  if (item.attributes?.length) {
    out.push(
      "## Styling",
      "",
      "Every part has `data-slot`. Style state with these attributes; Sodium's own CSS sits in `@layer sodium`, so unlayered CSS wins.",
      "",
    )
    for (const a of item.attributes)
      out.push(`- \`[data-slot="${a.part}"]\`: ${a.attrs.map((x) => `\`${x}\``).join(", ")}`)
    out.push("")
  }

  const contract = agentContract(item)
  if (item.agent) {
    const actions = contract
      ? [
          ...new Set([
            ...(contract.instance ?? []),
            ...Object.values(contract.composition).flat(),
            ...contract.conditional,
          ]),
        ]
      : item.agent.actions
    out.push(
      "## Agents",
      "",
      `Actions: ${actions.map((a) => `\`${a}\``).join(", ") || "none (read-only)"}. Reads: ${item.agent.reads.join(", ")}.`,
      item.agent.note ?? "",
      `See the [agent bridge guide](${siteUrl}/docs/agents) for setup and invocation.`,
      "",
    )
  }

  if (contract) {
    if (contract.instance?.length) out.push(`Direct actions on ${name} include ${contract.instance.join(", ")}.`, "")
    for (const [kind, actions] of Object.entries(contract.composition)) {
      out.push(`Use the ${kind} control within this item${actions.length ? " for " + actions.join(", ") : ""}.`, "")
    }
    if (contract.conditional.length)
      out.push(
        `State-dependent actions include ${contract.conditional.join(", ")}. Check the current snapshot before invoking them.`,
        "",
      )
    for (const [kind, actions] of Object.entries(contract.demo.controls)) {
      out.push(`The example uses a ${kind} control${actions.length ? " for " + actions.join(", ") : ""}.`, "")
    }
  }
  if (demoSteps(item).length) {
    out.push(
      "### Live example actions",
      "",
      "These steps operate the demo fixture in the documentation. In an application, first inspect the live snapshot for its own labels and values.",
      "",
      fence("json", JSON.stringify(demoSteps(item), null, 2)),
      "",
    )
  }

  if (item.keyboard?.length) {
    out.push(
      "## Keyboard",
      "",
      "| Keys | Action |",
      "| --- | --- |",
      ...item.keyboard.map(([k, a]) => `| ${k} | ${a} |`),
      "",
    )
  }

  out.push(
    ...compositionDocs(item, siteUrl, framework, uiSdk),
    "## Source",
    "",
    ...filesFor(item, framework).map((f) => `- \`${f.target}\``),
    `- npm: ${dependenciesFor(item, framework).join(", ")}`,
    "",
  )
  return out.join("\n")
}

export function llmsTxt(siteUrl: string): string {
  return [
    "# Sodium",
    "",
    "> Agent-first UI components for React and Solid, built on ui-sdk. Copy-in source, plain CSS with design tokens, no runtime styling. Every component is readable and operable by agents through the ui-sdk agent bridge.",
    "",
    "Copy source files into your project. React and Solid use the same stylesheet; all registry items are MIT-licensed.",
    "",
    "Primitives supply small unstyled controls, behaviors and layout mechanics. Components combine primitives into ready-to-use styled elements with props and variants. Blocks combine multiple components into complete UI sections. Templates connect those sections into full-page or multi-page workflows. Themes supply tokens across all layers. Registry items and index entries expose this classification in `meta.layer`.",
    "",
    `For a live example without the docs, open its \`meta.resources.preview\` URL. Choose a variant with \`example=item/variant\` and optionally set \`theme=light\` or \`theme=dark\`. [Example](${siteUrl}${previewHref("button/with-icon")}).`,
    "",
    "## UI and motion",
    "",
    `Browse [Sodium Library](${siteUrl}/library) or fetch the [combined index](${siteUrl}/library.json). Each entry in \`items\` has a layer-qualified \`id\` and a site-relative \`href\`. When present, \`pairedWith\` points to the ID of a matching interface or film.`,
    "",
    `For product video, use [Frames](${siteUrl}/frames/) and its [registry](${siteUrl}/frames/registry.json). Start with the [CLI guide](${siteUrl}/frames/guide). For example, pair Easing Editor with Curve Editor and copy both with \`npx sodium-mcp add easing-editor curve-editor\`.`,
    "",
    "## Fix clunky motion in an existing project",
    "",
    `Run \`npx skills add hluaguo/sodium --skill review-motion\` to add a skill that finds and fixes slow or janky transitions in any framework. [Try six common faults and their fixes](${siteUrl}/fix) or read the [skill](${siteUrl}/.well-known/agent-skills/review-motion/SKILL.md). No Sodium component is needed.`,
    "",
    "## Setup (once per project)",
    "",
    "1. Choose the matching framework and install its packages:",
    ...FRAMEWORKS.map(
      (fw) => `   - ${FRAMEWORK_INFO[fw].label}: \`npm install ${FRAMEWORK_INFO[fw].packages.join(" ")}\``,
    ),
    "2. Fetch the framework's theme registry item and write every entry of `files` to its `target` path using its `content`. Preserve existing files unless asked to update them.",
    ...FRAMEWORKS.flatMap((fw) =>
      TOKEN_SYSTEMS.map(
        (system) =>
          `   - ${FRAMEWORK_INFO[fw].label} / ${TOKEN_SYSTEM_INFO[system].label}: ${registryUrl(siteUrl, fw, TOKEN_SYSTEM_INFO[system].themeItem)}`,
      ),
    ),
    `3. Import \`${TOKEN_SYSTEM_INFO.css.stylesheet}\` once for plain CSS or use \`${TOKEN_SYSTEM_INFO.tailwind.stylesheet}\` as your Tailwind v4 CSS entry. The latter already imports tailwindcss and requires your Tailwind v4 build integration.`,
    '4. For Vite, set `optimizeDeps: { exclude: ["@ui-sdk/core"] }` so the app and adapter share one core instance.',
    "5. Resolve `@/` to `src/` (tsconfig paths and bundler alias), or rewrite imports to relative paths.",
    "",
    "Run `npx sodium-mcp add <name>` in the project to copy an item and its dependencies. Pass `--framework react|solid` and `--tokens css|tailwind` when the project does not make them obvious. It keeps edited files and prints the npm packages to install. To install by hand, follow the item's Markdown install list in order and install missing npm packages from the registry item's `dependencies`. For Tailwind v4, substitute `theme-tailwind` wherever a dependency names `theme`. React projects using the plain CSS theme with shadcn configured can use `npx shadcn@latest add <registry-json-url>`.",
    "",
    `For a Solid 2 app, the [setup page](${siteUrl}/solid) and its [Markdown version](${siteUrl}/docs/solid.md) add pieces with the shadcn CLI and \`${siteUrl}/r/solid/components.json\`.`,
    "",
    "- React: `/r/react/<name>.json` and `/r/react/<name>.md`",
    "- Solid: `/r/solid/<name>.json` and `/r/solid/<name>.md`",
    "",
    ...FRAMEWORKS.flatMap((fw) => [
      `## Rules for ${FRAMEWORK_INFO[fw].label}`,
      "",
      ...RULES[fw].map((rule) => `- ${rule}`),
      "",
    ]),
    "## Agent bridge",
    "",
    ...FRAMEWORKS.flatMap((fw) => [
      `### ${FRAMEWORK_INFO[fw].label}`,
      "",
      fence(
        "ts",
        `import { createAgent } from "${FRAMEWORK_INFO[fw].agentImport}"\nconst agent = createAgent()\nagent.snapshot()`,
      ),
      "",
    ]),
    'Use `agent.act({ steps })` to invoke component actions by accessible label. Changes go through component callbacks with `details.source === "agent"`. See the [agent bridge guide](' +
      siteUrl +
      "/docs/agents).",
    "",
    "## Recipes",
    "",
    `[Runnable recipes](${siteUrl}/docs/recipes.md) include a live example, an installation list and source for both frameworks. Both registry indexes also list recipes by example and part.`,
    "",
    ...recipes.map((recipe) => `- [${recipe.title}](${siteUrl}${recipeDocs(recipe)}) · ${recipe.example}`),
    "",
    "## Foundation",
    "",
    `- [Design tokens and Tailwind utilities](${siteUrl}/docs/design-tokens.md)`,
    `- [Theming and dark mode](${siteUrl}/docs/theming.md)`,
    `- [CSS motion and reduced motion](${siteUrl}/docs/motion.md)`,
    "",
    ...registry
      .filter((i) => i.type === "registry:style")
      .map(
        (i) =>
          `- ${i.title}: ${i.description} [React](${registryUrl(siteUrl, "react", i.name)}) · [Solid](${registryUrl(siteUrl, "solid", i.name)})`,
      ),
    "",
    ...REGISTRY_LAYERS.flatMap((layer) => [
      `## ${layerTitle(layer)}`,
      "",
      ...Object.entries(groups[layer]).flatMap(([group, names]) => [
        `### ${group}`,
        "",
        ...names
          .map((name) => getItem(name)!)
          .map(
            (i) =>
              `- ${i.title}: ${i.description} [React](${registryUrl(siteUrl, "react", i.name, "md")}) · [Solid](${registryUrl(siteUrl, "solid", i.name, "md")})`,
          ),
        "",
      ]),
    ]),
    "## Reproducible installs",
    "",
    "Save the framework index and its snapshot archive together. Verify the archive SHA-256 and compare installed files with meta.hashes before upgrading. Preserve local edits and review changes to shared files across every installed item.",
    "",
    "## Optional",
    "",
    `- [Agent skills for design and browser inspection](${siteUrl}/docs/skills.md)`,
    `- [Inspect interactions and motion with Sodium MCP](${siteUrl}/sodium-mcp.md)`,
    `- [All React docs in one file](${siteUrl}/r/react/llms-full.txt)`,
    `- [All Solid docs in one file](${siteUrl}/r/solid/llms-full.txt)`,
    `- Registry indexes: ${siteUrl}/r/react/index.json, ${siteUrl}/r/solid/index.json`,
    "- [ui-sdk agent bridge](https://ui-sdk.dev/docs/agents): createAgent, snapshot, act, query, WebMCP",
    "",
  ].join("\n")
}
