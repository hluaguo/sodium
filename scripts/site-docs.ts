import { mkdir, readFile, writeFile } from "node:fs/promises"
import { publicSkills, skillDirectory } from "../skills/registry.ts"
import { publishSkills } from "./skills.ts"
import {
  foundationExample,
  referenceColumns,
  referenceRow,
  themeModeExample,
  tokenGroups,
} from "../site/lib/foundations.ts"
import { GUIDE_META } from "../site/lib/guide-list.ts"
import { absoluteUrl } from "../site/lib/seo.ts"

await publishSkills(new URL("../skills/", import.meta.url), new URL("../public/", import.meta.url))

const readme = await readFile(new URL("../sodium-mcp/README.md", import.meta.url), "utf8")
await writeFile(new URL("../public/sodium-mcp.md", import.meta.url), readme)

await mkdir(new URL("../public/docs/", import.meta.url), { recursive: true })
const row = (values: string[]) => `| ${values.join(" | ")} |`
for (const guide of GUIDE_META) {
  const example = foundationExample(guide.href)
  if (!example && guide.href !== "/docs/skills") continue
  const parts = [
    `# Sodium · ${guide.title}`,
    guide.description,
    `[Interactive guide](${absoluteUrl(guide.href)})`,
    ...(example
      ? ["```css\n" + example + "\n```"]
      : [
          `[Discovery index](${absoluteUrl(skillDirectory + "/index.json")})`,
          ...publicSkills.flatMap((skill) => [
            `## [${skill.name}](${absoluteUrl(skill.path)})`,
            skill.summary,
            "```sh\n" + skill.install + "\n```",
            `> ${skill.prompt}`,
          ]),
        ]),
    ...(guide.href === "/docs/theming" ? ["## Switch color schemes", "```ts\n" + themeModeExample + "\n```"] : []),
    ...guide.answers.map((item) => `## ${item.question}\n\n${item.answer}`),
  ]
  if (guide.href === "/docs/design-tokens") {
    parts.push(
      "A dash means the default applies. Touch or narrow means a coarse pointer or a viewport no wider than 640px.",
    )
    for (const group of tokenGroups) {
      parts.push(
        `## ${group.name}`,
        group.summary,
        [
          row(referenceColumns),
          row(referenceColumns.map(() => "---")),
          ...group.tokens.map((token) => row(referenceRow(token))),
        ].join("\n"),
      )
    }
  }
  parts.push(
    "## Related guides and examples",
    guide.related.map(([path, label]) => `- [${label}](${absoluteUrl(path)})`).join("\n"),
  )
  await writeFile(new URL(`../public${guide.markdown}`, import.meta.url), parts.join("\n\n") + "\n")
}
