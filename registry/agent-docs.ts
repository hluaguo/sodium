/**
 * Text written for coding agents: the Copy-prompt for each component, its
 * Markdown docs, and llms.txt. Pure functions, shared by the docs site and the
 * registry build script.
 */
import {
  CATEGORIES,
  components,
  getItem,
  registry,
  resolveDependencies,
  SOLID_VERSION,
  TARGETS,
  UI_SDK_VERSION,
  type RegistryItem,
} from "./registry.ts"

const fence = (lang: string, code: string) => "```" + lang + "\n" + code + "\n```"

/** Rules that stop agents from writing React or Solid 1 code. */
export const SOLID_RULES = [
  "This is Solid 2, not React and not Solid 1. Use `class`, not `className`.",
  "Never destructure props; read `props.x` so it stays reactive. Use `omit`/`merge` from solid-js (not splitProps/mergeProps).",
  "Pass values, not accessors: `<Switch checked={on()} />`.",
  "Lists use `<For each={...}>`. Imports: `solid-js` for reactivity, `@solidjs/web` for render/Portal.",
  "Give every control an accessible name (`<label>`, `aria-label`, or a Label part) so people and agents can find it.",
]

function importLine(item: RegistryItem) {
  return `import { ${(item.parts ?? [item.title]).join(", ")} } from "@/components/ui/${item.name}"`
}

/** The prompt behind each component's "Copy prompt" button. */
export function installPrompt(name: string, siteUrl: string): string {
  const item = getItem(name)
  if (!item) throw new Error(`Unknown registry item: ${name}`)
  const chain = resolveDependencies(name)
  const npm = [`solid-js@${SOLID_VERSION}`, `@solidjs/web@${SOLID_VERSION}`, `@ui-sdk/solid@${UI_SDK_VERSION}`, `@ui-sdk/core@${UI_SDK_VERSION}`]

  return [
    `Add the Sodium ${item.title} component to this Solid 2 project. Sodium is a copy-in component library built on ui-sdk; you write its source files into the project.`,
    "",
    `1. Install packages (skip any already present): \`npm install ${npm.join(" ")}\``,
    `2. Fetch these registry items in order and write every entry of \`files\` to its \`target\` path with its \`content\`. Skip a file that already exists unless I say otherwise.`,
    ...chain.map((dep) => `   - ${siteUrl}/r/${dep.name}.json`),
    `3. Import \`${TARGETS.styles}/sodium.css\` once at the top of the global stylesheet (or the app entry), before other CSS.`,
    `4. In vite.config.ts set \`optimizeDeps: { exclude: ["@ui-sdk/core"] }\` so the app and @ui-sdk/solid share one copy of the core.`,
    `5. Make sure \`@/\` resolves to \`src/\` (tsconfig paths + Vite alias), or rewrite the imports to relative paths.`,
    "",
    "Use it like this:",
    "",
    fence("tsx", `${importLine(item)}\n\n${item.usage ?? ""}`),
    "",
    item.agent
      ? `Agent bridge: once on the page, \`createAgent()\` from "@ui-sdk/solid/agent" lists this ${item.title.toLowerCase()} by its label and can call ${item.agent.actions.map((a) => `\`${a}\``).join(", ")}.${item.agent.note ? " " + item.agent.note : ""}`
      : "",
    "",
    "Rules:",
    ...SOLID_RULES.map((rule) => `- ${rule}`),
    "",
    `Full docs: ${siteUrl}/r/${item.name}.md`,
  ]
    .filter((line, i, all) => !(line === "" && all[i - 1] === ""))
    .join("\n")
}

/** The Markdown twin of a component page, for agents. */
export function componentMarkdown(name: string, siteUrl: string): string {
  const item = getItem(name)
  if (!item) throw new Error(`Unknown registry item: ${name}`)
  const out = [`# ${item.title}`, "", item.description, ""]

  out.push("## Install", "", `Tell your agent: "Read ${siteUrl}/r/${item.name}.md and add the Sodium ${item.title} component." Or follow the steps:`, "")
  out.push(installPrompt(name, siteUrl), "")

  if (item.usage) out.push("## Usage", "", fence("tsx", `${importLine(item)}\n\n${item.usage}`), "")

  if (item.props?.length) {
    out.push("## Props", "", "| Prop | Part | Type | Default | Description |", "| --- | --- | --- | --- | --- |")
    for (const p of item.props) {
      out.push(`| \`${p.name}\` | ${p.part ?? item.title} | \`${p.type.replaceAll("|", "\\|")}\` | ${p.default ? `\`${p.default}\`` : ""} | ${p.description} |`)
    }
    out.push("", "Every part also takes its element's native props, plus `class`, `style` and `children` as values or functions of the part's state.", "")
  }

  if (item.attributes?.length) {
    out.push("## Styling", "", "Every part has `data-slot`. Style state with these attributes; Sodium's own CSS sits in `@layer sodium`, so unlayered CSS wins.", "")
    for (const a of item.attributes) out.push(`- \`[data-slot="${a.part}"]\`: ${a.attrs.map((x) => `\`${x}\``).join(", ")}`)
    out.push("")
  }

  if (item.agent) {
    out.push(
      "## Agents",
      "",
      `Actions: ${item.agent.actions.map((a) => `\`${a}\``).join(", ")}. Reads: ${item.agent.reads.join(", ")}.`,
      item.agent.note ?? "",
      "",
      fence("ts", `import { createAgent } from "@ui-sdk/solid/agent"\n\nconst agent = createAgent()\nagent.snapshot() // lists this ${item.title.toLowerCase()} with its label, state and actions`),
      "",
    )
  }

  if (item.keyboard?.length) {
    out.push("## Keyboard", "", "| Keys | Action |", "| --- | --- |", ...item.keyboard.map(([k, a]) => `| ${k} | ${a} |`), "")
  }

  out.push("## Source", "", ...item.files.map((f) => `- \`${f.target}\` (${siteUrl}/r/${item.name}.json)`), "")
  return out.join("\n")
}

/** /llms.txt: the index an agent reads first. */
export function llmsTxt(siteUrl: string): string {
  return [
    "# Sodium",
    "",
    "> Agent-first UI components for Solid 2, built on ui-sdk. Copy-in source, plain CSS with design tokens, no runtime styling. Every component is readable and operable by agents through the ui-sdk agent bridge.",
    "",
    "Sodium components are installed as source files, not an npm package. Each item below has a JSON registry entry (shadcn-compatible schema, with file contents) and a Markdown doc with install steps, usage, props and agent actions.",
    "",
    "## Rules for writing Sodium code",
    "",
    ...SOLID_RULES.map((rule) => `- ${rule}`),
    "",
    "## Foundation",
    "",
    ...registry.filter((i) => i.type === "registry:style").map((i) => `- [${i.title}](${siteUrl}/r/${i.name}.json): ${i.description}`),
    "",
    ...CATEGORIES.flatMap((cat) => {
      const items = components.filter((i) => i.category === cat)
      return items.length
        ? [`## ${cat}`, "", ...items.map((i) => `- [${i.title}](${siteUrl}/r/${i.name}.md): ${i.description} Registry: ${siteUrl}/r/${i.name}.json`), ""]
        : []
    }),
    "## Optional",
    "",
    `- [All docs in one file](${siteUrl}/llms-full.txt)`,
    `- [Registry index](${siteUrl}/r/index.json)`,
    "- [ui-sdk agent bridge](https://ui-sdk.dev/docs/agents): createAgent, snapshot, act, query, WebMCP",
    "",
  ].join("\n")
}

export function llmsFullTxt(siteUrl: string): string {
  return [llmsTxt(siteUrl), ...components.map((i) => componentMarkdown(i.name, siteUrl))].join("\n\n---\n\n")
}
