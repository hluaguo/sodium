import { buildPlaygroundAssets } from "./playground-assets.ts"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { publicSkills, skillDirectory } from "../skills/registry.ts"
import { publishSkills } from "./skills.ts"
import {
  foundationExample,
  framesCommand,
  referenceColumns,
  referenceRow,
  themeModeExample,
  themeTailwind,
  tokenGroups,
} from "../site/lib/foundations.ts"
import { defaultTheme, themePresets, themeUrl } from "../site/lib/theme-settings.ts"
import { GUIDE_META } from "../site/lib/guide-list.ts"
import { absoluteUrl, SITE_ORIGIN } from "../site/lib/seo.ts"
import { SOLID_INTRO, SOLID_TITLE, solidNotes, solidSteps, solidUse } from "../site/lib/solid-setup.ts"
import { recipeDocs, recipeHref, recipes } from "../sodium/registry/recipes.ts"
import {
  FRAMEWORKS,
  FRAMEWORK_INFO,
  getItem,
  itemHref,
  installItems,
  previewHref,
} from "../sodium/registry/registry.ts"
import { demosFor } from "../sodium/scripts/demos.ts"

await buildPlaygroundAssets()
await publishSkills(new URL("../skills/", import.meta.url), new URL("../public/", import.meta.url))

const readme = await readFile(new URL("../sodium-mcp/README.md", import.meta.url), "utf8")
await writeFile(new URL("../public/sodium-mcp.md", import.meta.url), readme)

await mkdir(new URL("../public/docs/", import.meta.url), { recursive: true })
const recipeIndex = ["# Sodium recipes", `[Try the examples](${absoluteUrl("/recipes")})`]
const slugs = new Set<string>()
for (const recipe of recipes) {
  const [name, variant] = recipe.example.split("/")
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(recipe.slug) || slugs.has(recipe.slug))
    throw new Error(`Recipe ${recipe.slug} needs a unique lowercase URL slug.`)
  slugs.add(recipe.slug)
  recipeIndex.push(`## [${recipe.title}](${absoluteUrl(recipeDocs(recipe))})`, recipe.summary)
  const parts = [
    "# " + recipe.title,
    recipe.summary,
    `[Interactive guide](${absoluteUrl(recipeHref(recipe))}) · [Live example](${absoluteUrl(previewHref(recipe.example))})`,
    "**Try it** " + recipe.tryIt,
    ...recipe.steps.flatMap(([title, text], i) => [`## ${i + 1}. ${title}`, text]),
    "## Built with",
    recipe.parts
      .map((part) => {
        const item = getItem(part)
        if (!item?.layer) throw new Error(`Recipe ${recipe.slug} references missing part ${part}.`)
        return `- [${item.title}](${absoluteUrl(itemHref(item))})`
      })
      .join("\n"),
    `Follow the [project setup](${absoluteUrl("/llms.txt")}). These examples use the plain CSS theme. For Tailwind v4 substitute \`theme-tailwind\` for \`theme\`.`,
  ]
  for (const framework of FRAMEWORKS) {
    const demo = demosFor(framework, name).variants.find((entry) => entry.name === variant)
    if (!demo || recipe.example !== name + "/" + demo.name || recipe.parts[0] !== name)
      throw new Error(`Recipe ${recipe.slug} needs a ${framework} variant of its first part. Check ${recipe.example}.`)
    const items = installItems(name, "css", demo.dependencies)
    for (const part of recipe.parts)
      if (!items.some((item) => item.name === part))
        throw new Error(`Recipe ${recipe.slug} names ${part} but its ${framework} example never installs it.`)
    parts.push(
      "## " + FRAMEWORK_INFO[framework].label,
      `[API reference](${absoluteUrl(`/r/${framework}/${name}.md`)})`,
      "Install the following registry files in order.",
      items
        .map((item, i) => `${i + 1}. [${item.name}](${absoluteUrl(`/r/${framework}/${item.name}.json`)})`)
        .join("\n"),
      "```tsx\n" + demo.code.trimEnd() + "\n```",
    )
  }
  await writeFile(new URL("../public" + recipeDocs(recipe), import.meta.url), parts.join("\n\n") + "\n")
}
const solidGuide = (tokens: "css" | "tailwind") =>
  solidSteps(SITE_ORIGIN, tokens).flatMap((step, i) => [
    `${i + 1}. ${step.title}`,
    ...step.blocks.flatMap(({ file, text }) => [...(file ? [`\`${file}\``] : []), "```\n" + text + "\n```"]),
  ])
await writeFile(
  new URL("../public/docs/solid.md", import.meta.url),
  [
    `# ${SOLID_TITLE}`,
    SOLID_INTRO,
    `[Page with live examples](${absoluteUrl("/solid")})`,
    "## Set up with plain CSS",
    ...solidGuide("css"),
    "## Set up with Tailwind CSS 4",
    ...solidGuide("tailwind"),
    "## Then use it",
    "```tsx\n" + solidUse + "\n```",
    ...solidNotes.flatMap((note) => [`## ${note.title}`, note.text]),
  ].join("\n\n") + "\n",
)
await writeFile(new URL("../public/docs/recipes.md", import.meta.url), recipeIndex.join("\n\n") + "\n")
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
    ...(guide.href === "/docs/theming"
      ? [
          "## Presets",
          themePresets
            .map(({ name, settings }) => `- [${name}](${themeUrl(settings, absoluteUrl(guide.href))})`)
            .join("\n"),
          "## Tailwind v4",
          "```css\n" + themeTailwind(defaultTheme) + "\n```",
          "## Switch color schemes",
          "```ts\n" + themeModeExample + "\n```",
        ]
      : []),
    ...guide.answers.map((item) => `## ${item.question}\n\n${item.answer}`),
  ]
  if (guide.href === "/docs/motion") {
    parts.push(
      "## Make a product video",
      `Preview [Canary Rollout](${absoluteUrl("/frames/canary-rollout")}) in [Sodium Frames](${absoluteUrl("/frames/")}). Run this command from your project with Node 22.18 or later.`,
      "```sh\n" + framesCommand + "\n```",
      `Open \`release-day/index.html\` to play the film. Follow the [Frames quick start](${absoluteUrl("/frames/guide")}) to edit it.`,
    )
  }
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
