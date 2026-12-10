/**
 * Text written for coding agents: the Copy-prompt for each component, its
 * Markdown docs, and llms.txt. Pure functions, shared by the docs site and the
 * registry build script. Everything framework-specific takes a `framework`.
 */
import {
  CATEGORIES,
  components,
  dependenciesFor,
  filesFor,
  FRAMEWORK_INFO,
  FRAMEWORKS,
  getItem,
  installItems,
  registry,
  resolveDependencies,
  TOKEN_SYSTEM_INFO,
  TOKEN_SYSTEMS,
  usageFor,
  type Framework,
  type TokenSystem,
  type RegistryItem,
} from "./registry.ts"

const fence = (lang: string, code: string) => "```" + lang + "\n" + code + "\n```"

const NAME_RULE =
  "Give every control an accessible name (`<label>`, `aria-label`, or a Label part) so people and agents can find it."
const TOKEN_RULE =
  "Use one theme per project. Plain CSS uses `theme` and --sd-* custom properties. Tailwind v4 uses `theme-tailwind`, which maps the same properties with CSS-first `@theme inline` and declares `@layer ui-sdk, theme, base, sodium, components, utilities;`."
const DESIGN_RULE =
  "Follow Sodium's Spatially Continuous Kinetic Minimalism rules: pure monochrome surfaces with semantic status colors only, flat hierarchy (no nested boxes, resting shadows, or decorative gradients), strict 4px spacing grid, progressive disclosure by intent, compositor-only motion with viewport-scaled tokens, and 150ms fade-only reduced motion."

/** Rules that keep agents writing the right framework's code. */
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

export const registryUrl = (siteUrl: string, framework: Framework, name: string, ext: "json" | "md" = "json") =>
  `${siteUrl}/r/${framework}/${name}.${ext}`

function importLine(item: RegistryItem) {
  return `import { ${(item.parts ?? [item.title]).join(", ")} } from "@/components/ui/${item.name}"`
}

/** The copyable prompt is an entry point, not a duplicate of the reference. */
export function installPrompt(
  name: string,
  siteUrl: string,
  framework: Framework,
  tokenSystem: TokenSystem = "css",
): string {
  const item = getItem(name)
  if (!item) throw new Error(`Unknown registry item: ${name}`)
  const info = FRAMEWORK_INFO[framework]
  return [
    `Add Sodium ${item.title} to this ${info.label} project.`,
    item.type === "registry:ui"
      ? `Read ${siteUrl}/llms.txt for shared setup and ${info.label} rules, then ${registryUrl(siteUrl, framework, name, "md")} for its API and examples.`
      : `Use the target paths and npm dependencies in the registry JSON. See ${siteUrl}/llms.txt for project setup.`,
    "Install these registry items in order:",
    ...installItems(name, tokenSystem).map((dep) => `- ${registryUrl(siteUrl, framework, dep.name)}`),
    "Write each file to its target path; preserve existing files unless I ask you to replace them.",
  ].join("\n")
}

/** A variant's title and complete source, for one framework. */
export type VariantSource = { title: string; code: string }

/** The Markdown twin of a component page, for agents. */
export function componentMarkdown(
  name: string,
  siteUrl: string,
  framework: Framework,
  variants: VariantSource[] = [],
): string {
  const item = getItem(name)
  if (!item) throw new Error(`Unknown registry item: ${name}`)
  const info = FRAMEWORK_INFO[framework]
  const other = FRAMEWORKS.find((f) => f !== framework)!
  const out = [`# ${item.title} (${info.label})`, "", item.description, ""]
  if (item.layer) out.push(`Composition layer: ${item.layer}`, "")
  out.push(`Also for ${FRAMEWORK_INFO[other].label}: ${registryUrl(siteUrl, other, item.name, "md")}`, "")
  if (item.block) {
    out.push(
      item.layer === "component" ? "## Motion effect" : "## Application block",
      "",
      `MIT-licensed · ${item.block.group}`,
      "",
      ...item.block.features.map((feature) => `- ${feature}`),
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

  if (variants.length) {
    out.push("## Variants", "", "Complete examples of other configurations. Each is a whole file you can adapt.", "")
    for (const variant of variants) out.push(`### ${variant.title}`, "", fence("tsx", variant.code.trimEnd()), "")
  }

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

  if (item.agent) {
    out.push(
      "## Agents",
      "",
      `Actions: ${item.agent.actions.map((a) => `\`${a}\``).join(", ") || "none (read-only)"}. Reads: ${item.agent.reads.join(", ")}.`,
      item.agent.note ?? "",
      `See the [agent bridge guide](${siteUrl}/docs/agents) for setup and invocation.`,
      "",
    )
  }

  if (item.block?.steps.length) {
    out.push(
      "### Live example actions",
      "",
      "These steps operate the demo fixture in the documentation. In an application, first inspect the live snapshot for its own labels and values.",
      "",
      fence("json", JSON.stringify(item.block.steps, null, 2)),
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
    "## Source",
    "",
    ...filesFor(item, framework).map((f) => `- \`${f.target}\``),
    `- npm: ${dependenciesFor(item, framework).join(", ")}`,
    "",
  )
  return out.join("\n")
}

/** /llms.txt: the index an agent reads first. */
export function llmsTxt(siteUrl: string): string {
  return [
    "# Sodium",
    "",
    "> Agent-first UI components for React and Solid, built on ui-sdk. Copy-in source, plain CSS with design tokens, no runtime styling. Every component is readable and operable by agents through the ui-sdk agent bridge.",
    "",
    "Copy source files into your project. React and Solid use the same stylesheet; all registry items are MIT-licensed.",
    "",
    "Primitives share headless behavior, components provide reusable controls and effects, blocks compose tasks, and templates compose whole pages. Themes supply tokens across all layers. Registry items and index entries expose this classification in `meta.layer`.",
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
    "For each component, follow its Markdown install list in order and install missing npm packages from the registry item's `dependencies`. For Tailwind v4, substitute `theme-tailwind` wherever a dependency names `theme`. React projects using the plain CSS theme with shadcn configured can use `npx shadcn@latest add <registry-json-url>`.",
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
    "## Foundation",
    "",
    ...registry
      .filter((i) => i.category === "Foundation")
      .map(
        (i) =>
          `- ${i.title}: ${i.description} React: ${registryUrl(siteUrl, "react", i.name)} · Solid: ${registryUrl(siteUrl, "solid", i.name)}`,
      ),
    "",
    ...CATEGORIES.flatMap((cat) => {
      const items = components.filter((i) => i.category === cat)
      return items.length
        ? [
            `## ${cat}`,
            "",
            ...items.map(
              (i) =>
                `- ${i.title}: ${i.description} [React](${registryUrl(siteUrl, "react", i.name, "md")}) · [Solid](${registryUrl(siteUrl, "solid", i.name, "md")})`,
            ),
            "",
          ]
        : []
    }),
    "## Optional",
    "",
    `- [Inspect interactions and motion with Sodium MCP](${siteUrl}/sodium-mcp.md)`,
    `- [All React docs in one file](${siteUrl}/r/react/llms-full.txt)`,
    `- [All Solid docs in one file](${siteUrl}/r/solid/llms-full.txt)`,
    `- Registry indexes: ${siteUrl}/r/react/index.json, ${siteUrl}/r/solid/index.json`,
    "- [ui-sdk agent bridge](https://ui-sdk.dev/docs/agents): createAgent, snapshot, act, query, WebMCP",
    "",
  ].join("\n")
}

export function llmsFullTxt(
  siteUrl: string,
  framework: Framework,
  variants: (name: string) => VariantSource[] = () => [],
): string {
  return [
    llmsTxt(siteUrl),
    ...components.map((i) => componentMarkdown(i.name, siteUrl, framework, variants(i.name))),
  ].join("\n\n---\n\n")
}
