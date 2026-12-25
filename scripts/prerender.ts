import { existsSync, readFileSync } from "node:fs"
import { execFileSync } from "node:child_process"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { dirname } from "node:path"
import { redirects } from "../site/lib/redirects.ts"
import { LIBRARY_TYPES, SECTIONS } from "../site/lib/nav-sections.ts"
import { loadFirstPaint } from "./first-paint.ts"
import { routeEntryKeys } from "./route-entries.ts"
import { socialCard } from "./social-card.ts"
import { publicSkills } from "../skills/registry.ts"
import { primitiveNote } from "../sodium/registry/primitive-notes.ts"
import { sdkControls } from "../sodium/scripts/demos.ts"
import { installPrompt } from "../sodium/registry/agent-docs.ts"
import {
  examplePath,
  resourcesFor,
  FRAMEWORK_INFO,
  FRAMEWORKS,
  getItem,
  partsOf,
  usedBy,
  resolveDependencies,
  TOKEN_SYSTEM_INFO,
  usageFor,
  type Framework,
  type RegistryItem,
  type CatalogItem,
} from "../sodium/registry/registry.ts"
import { variantsFor } from "../sodium/registry/variants.ts"
import {
  SOLID_INTRO,
  SOLID_TITLE,
  solidLibraries,
  solidNotes,
  solidPieces,
  solidSteps,
  solidUse,
} from "../site/lib/solid-setup.ts"
import { recipeDocs, recipeHref, recipes, recipesFor } from "../sodium/registry/recipes.ts"
import {
  BLOCK_GROUPS,
  blockItems,
  COMPONENT_FAMILIES,
  familyItems,
  familyOf,
  orderedBlocks,
  CATALOG_COMPONENTS,
  MOTIONS,
  PRIMITIVES,
  itemHref,
  TEMPLATES,
} from "../site/lib/discovery.ts"
import { addCommand, itemId } from "../site/lib/add-command.ts"
import { interfaceFor } from "../site/lib/library-pairs.ts"
import { entries } from "../frames/kit/scripts/frames.mjs"
import { layerNames } from "../frames/kit/registry.ts"
import { REPOSITORY, sourceHref } from "../site/lib/repository.ts"
import { previewHref } from "../sodium/registry/contracts.ts"
import { FAQ } from "../site/lib/faq.ts"
import { faults, fixSkill } from "../site/lib/fix-faults.ts"
import { works, workHref, workSource } from "../site/playground/works.ts"
import {
  foundationExample,
  framesCommand,
  groupId,
  referenceColumns,
  referenceRow,
  themeModeExample,
  tokenGroups,
} from "../site/lib/foundations.ts"
import { GUIDE_META, mcpConnections, mcpSetup } from "../site/lib/guide-list.ts"
import {
  absoluteUrl,
  frameKind,
  itemKind,
  structuredData,
  socialImage,
  NOT_FOUND_TITLE,
  pageMeta,
  ROBOTS,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_ORIGIN,
  sitePaths,
  type PageMeta,
} from "../site/lib/seo.ts"

const dist = new URL("../dist/", import.meta.url)
const esc = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;")
const inline = (text: string) => esc(text).replace(/`([^`]+)`/g, "<code>$1</code>")
const code = (text: string, lang = "tsx") => `<pre><code class="language-${lang}">${esc(text)}</code></pre>`
const link = (href: string, text: string) => `<a href="${esc(href)}">${esc(text)}</a>`
const list = (items: string[]) => (items.length ? `<ul>${items.map((item) => `<li>${item}</li>`).join("")}</ul>` : "")
const itemPath = itemHref
const itemLink = (item: CatalogItem) => `${link(itemPath(item), item.title)}: ${inline(item.description)}`
const label = (framework: Framework) => FRAMEWORK_INFO[framework].label
function commitDates() {
  const dates = new Map<string, string>()
  try {
    const log = execFileSync("git", ["log", "--no-merges", "--format=%x00%cI", "--name-only"], {
      cwd: new URL("..", import.meta.url),
      encoding: "utf8",
      maxBuffer: 256 * 1024 * 1024,
      stdio: ["ignore", "pipe", "ignore"],
    })
    let date = ""
    for (const line of log.split("\n")) {
      if (line.startsWith("\0")) date = line.slice(1)
      else if (line && !dates.has(line)) dates.set(line, date)
    }
  } catch {}
  return dates
}

const dates = commitDates()
const newest = (values: (string | undefined)[]) =>
  values.reduce<string | undefined>((a, b) => (b && (!a || Date.parse(b) > Date.parse(a)) ? b : a), undefined)
function lastCommit(paths: string[]) {
  const patterns = paths.flatMap((p) => (p.startsWith("sodium/") ? [p, p.slice("sodium/".length)] : [p]))
  return newest(
    [...dates]
      .filter(([file]) => patterns.some((p) => (p.endsWith("/") ? file.startsWith(p) : file === p)))
      .map(([, d]) => d),
  )
}

function itemModified({ name }: CatalogItem) {
  const item = getItem(name)!
  const sources = [...item.sharedFiles, ...Object.values(item.implementations ?? {}).flat()]
  return lastCommit([
    ...sources.map((file) => `sodium/registry/${file.path}`),
    ...FRAMEWORKS.flatMap((fw) => [
      `sodium/registry/${examplePath(item, fw)}`,
      `sodium/registry/${fw}/variants/${item.name}/`,
    ]),
  ])
}

const pieces = new Map((await entries()).map((piece) => [piece.id, piece]))
const modifiedCache = new Map<string, string | undefined>()
function modified(meta: PageMeta): string | undefined {
  if (modifiedCache.has(meta.path)) return modifiedCache.get(meta.path)
  let date: string | undefined
  switch (meta.kind) {
    case "frame":
      date = lastCommit(["frames/" + pieces.get(meta.frame!.id)!.path])
      break
    case "frames":
    case "library":
      date = lastCommit(["frames/kit/", "site/pages/shelf.tsx", "site/pages/frames.tsx", "sodium/registry/"])
      break
    case "primitive":
    case "component":
    case "block":
    case "template":
      date = itemModified(meta.item!)
      break
    case "templates":
      date = newest(TEMPLATES.map(itemModified))
      break
    case "playground":
      date = newest([
        lastCommit(["site/pages/playground.tsx", "site/pages/playground.css", "site/playground/"]),
        ...(meta.work ? [meta.work] : works).map((work) => itemModified(getItem(work.component)!)),
      ])
      break
    case "recipe":
    case "recipes":
      date = newest([
        lastCommit(["site/pages/recipes.tsx", "sodium/registry/recipes.ts"]),
        ...(meta.recipe ? [meta.recipe] : recipes).flatMap((entry) =>
          entry.parts.map((part) => itemModified(getItem(part)!)),
        ),
      ])
      break
    case "components":
      date = newest(CATALOG_COMPONENTS.map(itemModified))
      break
    case "blocks":
      date = newest(orderedBlocks.map(itemModified))
      break
    case "motion":
      date = newest(MOTIONS.map(itemModified))
      break
    case "primitives":
      date = newest([lastCommit(["sodium/registry/primitive-notes.ts"]), ...PRIMITIVES.map(itemModified)])
      break
    case "guide":
      date = lastCommit([
        "site/pages/guides.tsx",
        "site/lib/guide-list.ts",
        ...(meta.path === "/docs/skills" ? ["skills/"] : []),
        ...(meta.guide?.group === "Foundations"
          ? ["site/pages/foundations.tsx", "site/lib/foundations.ts", "sodium/registry/tokens.ts"]
          : []),
      ])
      break
    case "fix":
      date = lastCommit([
        "site/pages/fix.tsx",
        "site/pages/fix-screen.tsx",
        "site/lib/fix-faults.ts",
        "skills/review-motion/",
      ])
      break
    case "solid":
      date = lastCommit(["site/pages/solid.tsx", "site/pages/team-plan.tsx", "site/lib/solid-setup.ts"])
      break
    case "brand":
      date = lastCommit(["site/pages/brand.tsx", "site/lib/brand.tsx"])
      break
    default:
      date = newest([
        lastCommit(["site/pages/", "site/lib/faq.ts"]),
        ...sitePaths()
          .filter((path) => path !== meta.path)
          .map((path) => modified(pageMeta(path)!)),
      ])
  }
  modifiedCache.set(meta.path, date)
  return date
}

function itemBody(item: RegistryItem) {
  const agents = item.agent ? " AI agents can read and operate it through the UI SDK agent bridge." : ""
  const out = [
    `<h1>${esc(item.title)}</h1>`,
    `<p>${inline(item.description)}</p>`,
    `<p>${esc(item.title)} is a free, MIT-licensed ${itemKind(item)} in the ${esc(familyOf(item))} group from ${SITE_NAME}, with copy-in source for React 19 and Solid 2 built on UI SDK.${agents}</p>`,
  ]
  out.push(
    `<p>View source on GitHub · ${FRAMEWORKS.map((fw) => link(sourceHref(item.name, fw), label(fw))).join(" · ")}</p>`,
  )
  if (item.features) out.push(list(item.features.map(inline)))

  out.push(
    "<h2>Install</h2>",
    `<p>Sodium is copy-in: the source goes into your project. Follow ${link("/docs", "Get Started")} once, then run this in your project:</p>`,
    code(addCommand([itemId(item.name)]), "bash"),
    "<p>Or write each registry item's files to their target paths, in order:</p>",
    list(
      resolveDependencies(item.name).map(
        (dep) =>
          `${esc(dep.title)}: ${FRAMEWORKS.map((fw) => link(`/r/${fw}/${dep.name}.json`, `${label(fw)} JSON`)).join(" · ")}`,
      ),
    ),
    "<p>React projects with shadcn configured can run:</p>",
    code(`npx shadcn@latest add ${SITE_ORIGIN}/r/react/${item.name}.json`, "bash"),
    "<p>Or give a coding agent this prompt:</p>",
    code(installPrompt(item.name, SITE_ORIGIN, "react"), "text"),
  )

  const usages = FRAMEWORKS.map((fw) => [fw, usageFor(item, fw)] as const).filter(([, usage]) => usage)
  if (usages.length) {
    const parts = (item.parts ?? [item.title]).join(", ")
    out.push("<h2>Usage</h2>")
    for (const [fw, usage] of usages)
      out.push(`<h3>${label(fw)}</h3>`, code(`import { ${parts} } from "@/components/ui/${item.name}"\n\n${usage}`))
  }

  const variants = variantsFor(item.name)
  if (variants.length) out.push("<h2>Variants</h2>", list(variants.map((v) => esc(v.title))))

  if (item.props?.length) {
    out.push(
      "<h2>Props</h2>",
      "<table><thead><tr><th>Prop</th><th>Part</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody>",
      ...item.props.map(
        (p) =>
          `<tr><td><code>${esc(p.name)}</code></td><td>${esc(p.part ?? item.title)}</td><td><code>${esc(p.type)}</code></td><td>${p.default ? `<code>${esc(p.default)}</code>` : ""}</td><td>${inline(p.description)}</td></tr>`,
      ),
      "</tbody></table>",
    )
  }

  if (item.keyboard?.length) {
    out.push(
      "<h2>Keyboard</h2>",
      "<table><thead><tr><th>Keys</th><th>Action</th></tr></thead><tbody>",
      ...item.keyboard.map(([keys, action]) => `<tr><td>${inline(keys)}</td><td>${inline(action)}</td></tr>`),
      "</tbody></table>",
    )
  }

  if (item.agent) {
    const actions = item.agent.actions.map((a) => `<code>${esc(a)}</code>`).join(", ") || "none (read-only)"
    out.push(
      "<h2>Agents</h2>",
      `<p>Through the ${link("/docs/agents", "agent bridge")}, an AI agent can read ${esc(item.agent.reads.join(", "))} and run these actions: ${actions}.</p>`,
    )
    if (item.agent.note) out.push(`<p>${inline(item.agent.note)}</p>`)
  }

  const controls = FRAMEWORKS.flatMap((fw) =>
    sdkControls(item, fw).map((control) => link(control.docs, control.module)),
  )
  const parts = [...partsOf(item.name).map(itemLink), ...controls]
  const consumers = usedBy(item.name)
  if (parts.length) out.push('<h2 id="parts">Built from</h2>', list(parts))
  if (consumers.length)
    out.push(
      `<h2${parts.length ? "" : ' id="parts"'}>Used by</h2>`,
      list(consumers.map((consumer) => link(itemPath(consumer), consumer.title))),
    )
  const guides = recipesFor(item.name)
  const scenes = works.filter((work) => work.component === item.name)
  if (scenes.length) out.push("<h2>Playground</h2>", list(scenes.map((work) => link(workHref(work), work.title))))
  if (guides.length) out.push("<h2>Recipes</h2>", list(guides.map((entry) => link(recipeHref(entry), entry.title))))

  out.push(
    `<p>${link(previewHref(item.name), "Open standalone preview")}</p>`,
    "<h2>Docs for agents</h2>",
    list(FRAMEWORKS.map((fw) => link(`/r/${fw}/${item.name}.md`, `${item.title} for ${label(fw)} (Markdown)`))),
  )
  return out.join("\n")
}

function componentIndex(level: 2 | 3) {
  return COMPONENT_FAMILIES.map(
    (family) => `<h${level}>${esc(family)}</h${level}>\n${list(familyItems(family).map(itemLink))}`,
  ).join("\n")
}

function blockIndex(level: 2 | 3) {
  return BLOCK_GROUPS.map(
    (group) => `<h${level}>${esc(group)}</h${level}>\n${list(blockItems(group).map(itemLink))}`,
  ).join("\n")
}

const guideLinks = () => list(GUIDE_META.map((g) => `${link(g.href, g.title)}: ${esc(g.description)}`))

function guideBody(meta: PageMeta) {
  const guide = meta.guide!
  const out = [`<h1>${esc(guide.title)}</h1>`, `<p>${esc(guide.description)}</p>`]
  const example = foundationExample(guide.href)
  if (example) {
    out.push(code(example, "css"))
    if (guide.href === "/docs/theming")
      out.push('<h2 id="theme-mode">Switch color schemes</h2>', code(themeModeExample, "ts"))
    if (guide.href === "/docs/motion")
      out.push(
        '<h2 id="product-video">Make a product video</h2>',
        `<p>Preview ${link("/frames/canary-rollout", "Canary Rollout")} in ${link("/frames/", "Sodium Frames")}. Run this command from your project with Node 22.18 or later.</p>`,
        code(framesCommand, "bash"),
        `<p>Open <code>release-day/index.html</code> to play the film. Follow the ${link("/frames/guide", "Frames quick start")} to edit it.</p>`,
      )
    if (guide.href === "/docs/design-tokens") {
      out.push(
        "<p>A dash means the default applies. Touch or narrow means a coarse pointer or a viewport no wider than 640px.</p>",
      )
      for (const group of tokenGroups) {
        out.push(
          `<h2 id="${groupId(group.name)}">${esc(group.name)}</h2>`,
          `<p>${esc(group.summary)}</p>`,
          `<div class="token-table"><table><thead><tr>${referenceColumns.map((label) => `<th scope="col">${esc(label)}</th>`).join("")}</tr></thead><tbody>`,
          ...group.tokens.map(
            (token) =>
              `<tr>${referenceRow(token)
                .map((value) => `<td>${esc(value)}</td>`)
                .join("")}</tr>`,
          ),
          "</tbody></table></div>",
        )
      }
    }
  } else if (guide.href === "/docs") {
    out.push(
      "<h2>With an agent</h2>",
      code(
        `Read ${SITE_ORIGIN}/llms.txt. Set up Sodium in this React project with the CSS token system (theme). Import ${TOKEN_SYSTEM_INFO.css.stylesheet} and add Button, Input and Dialog from the react registry.`,
        "text",
      ),
      "<h2>By hand</h2>",
    )
    for (const fw of FRAMEWORKS) {
      out.push(
        `<h3>${label(fw)}</h3>`,
        code(`npm install ${FRAMEWORK_INFO[fw].packages.join(" ")}`, "bash"),
        `<p>Write the theme from ${link(`/r/${fw}/theme.json`, "theme.json")} to <code>${TOKEN_SYSTEM_INFO.css.stylesheet}</code> (or ${link(`/r/${fw}/theme-tailwind.json`, "theme-tailwind.json")} for Tailwind v4) and import it once.</p>`,
      )
    }
    out.push(
      "<p>With Vite, exclude the shared UI SDK runtime from pre-bundling and resolve <code>@/</code> to <code>src/</code>:</p>",
      code(`optimizeDeps: { exclude: ["@ui-sdk/core"] },\nresolve: { alias: { "@": "/src" } },`, "ts"),
      `<p>Then choose a ${link("/components", "component")} or ${link("/blocks", "block")} and copy the files from its registry JSON into their target paths, including dependencies.</p>`,
    )
  } else if (guide.href === "/docs/agents") {
    out.push(
      "<h2>Inspect controls</h2>",
      "<p>Create the bridge before your components render. The snapshot lists registered controls by accessible name with their state and available actions.</p>",
      ...FRAMEWORKS.map((fw) =>
        code(
          `import { createAgent } from "${FRAMEWORK_INFO[fw].agentImport}"\n\nexport const agent = createAgent()\nagent.snapshot()`,
          "ts",
        ),
      ),
      "<h2>Run actions</h2>",
      '<p>Each step runs through the component API with <code>details.source === "agent"</code>.</p>',
      code(
        'await agent.act({\n  steps: [\n    { ref: "Project name", action: "setValue", args: ["Atlas"] },\n    { ref: "Save settings", action: "press" },\n  ],\n})',
        "ts",
      ),
    )
  } else if (guide.href === "/docs/skills") {
    for (const skill of publicSkills) {
      out.push(
        `<h2 id="${skill.name}">${esc(skill.title)}</h2>`,
        `<p>${esc(skill.summary)} ${link(skill.path, skill.name + "/SKILL.md")}</p>`,
        code(skill.install, "bash"),
        `<blockquote>${esc(skill.prompt)}</blockquote>`,
      )
    }
  } else if (guide.href === "/docs/mcp") {
    out.push(
      '<h2 id="connect">Connect your agent</h2>',
      `<p>${esc(mcpSetup)}</p>`,
      ...mcpConnections.flatMap(({ title, text, language }) => [`<h3>${esc(title)}</h3>`, code(text, language)]),
    )
  }
  out.push(
    '<h2 id="questions">Common questions</h2>',
    ...guide.answers.map((item) => `<h3 id="${item.id}">${esc(item.question)}</h3><p>${esc(item.answer)}</p>`),
    '<h2 id="related">Related guides and examples</h2>',
    list(guide.related.map(([href, label]) => link(href, label))),
  )
  out.push(`<p>For agents: ${link(guide.markdown, guide.markdown.slice(1))}</p>`)
  return out.join("\n")
}

function primitiveBody(item: RegistryItem) {
  const usage = readFileSync(new URL("../sodium/registry/" + examplePath(item, "react"), import.meta.url), "utf8")
  const note = primitiveNote(item.name)
  const parts = partsOf(item.name)
  const consumers = usedBy(item.name)
  const guides = recipesFor(item.name)
  return [
    `<h1>${esc(item.title)}</h1>`,
    `<p>${inline(item.description)}</p>`,
    `<p>${esc(item.title)} is a free, MIT-licensed ${itemKind(item)} from ${SITE_NAME}. The same source works in React 19 and Solid 2.</p>`,
    "<h2>Install</h2>",
    code(addCommand([itemId(item.name)]), "bash"),
    "<h2>Usage</h2>",
    code(usage.trimEnd(), "ts"),
    note ? `<p>${esc(note)}</p>` : "",
    ...(parts.length ? ["<h2>Built from</h2>", list(parts.map(itemLink))] : []),
    ...(consumers.length ? ["<h2>Used by</h2>", list(consumers.map(itemLink))] : []),
    ...(guides.length ? ["<h2>Recipes</h2>", list(guides.map((entry) => link(recipeHref(entry), entry.title)))] : []),
    "<h2>Docs for agents</h2>",
    list(
      FRAMEWORKS.map((fw) => link(resourcesFor(item, fw).docs!, `${item.title} for ${label(fw)} (Markdown)`)).concat(
        link(`/r/react/${item.name}.json`, `${item.name}.json`),
      ),
    ),
  ]
    .filter(Boolean)
    .join("\n")
}

function frameBody(meta: PageMeta) {
  const piece = pieces.get(meta.frame!.id)!
  const paired = getItem(interfaceFor.get(piece.id) ?? "")
  const out = [
    `<h1>${esc(piece.name)}</h1>`,
    `<p>${esc(piece.description)}</p>`,
    `<p>${esc(piece.name)} is a free, MIT-licensed ${frameKind(meta.frame!)} from ${link("/frames/", "Sodium Frames")}. It is TypeScript you copy and edit.</p>`,
  ]
  if (paired) out.push(`<p>Matching interface · ${link(itemHref(paired), paired.title)}</p>`)
  out.push(
    "<h2>Add it to a project</h2>",
    code(`npx sodium-mcp add frame:${piece.id}`, "bash"),
    "<h2>Start a film with it</h2>",
    code(`npx sodium-mcp frames init ${piece.id}`, "bash"),
  )
  if (piece.media?.length) out.push("<h2>Your own media</h2>", list(piece.media.map(esc)))
  if (!piece.music)
    out.push(
      "<h2>Key frames</h2>",
      list(piece.samples.map(([at, name]) => `${(at * piece.duration).toFixed(2)}s · ${esc(name)}`)),
    )
  if (piece.parts?.length)
    out.push(
      "<h2>Built from</h2>",
      list(piece.parts.flatMap((id) => (pieces.has(id) ? link("/frames/" + id, pieces.get(id)!.name) : []))),
    )
  return out.join("\n")
}

function body(meta: PageMeta) {
  switch (meta.kind) {
    case "library":
      return [
        "<h1>Library</h1>",
        `<p>${esc(SITE_DESCRIPTION)}</p>`,
        list(LIBRARY_TYPES.map((type) => link(type.href, type.label))),
        link("/library.json", "Library index for agents"),
      ].join("\n")
    case "frame":
      return frameBody(meta)
    case "frames":
      return [
        `<h1>${esc(meta.crumbs.at(-1)!.name)}</h1>`,
        `<p>${esc(meta.description)}</p>`,
        list([
          link("/frames/make", "Make a launch video"),
          link("/frames/guide", "Quick start"),
          link("/frames/films", "Direct a film"),
          link("/frames/styles", "Styles"),
          link("/frames/registry.json", "Frames registry"),
        ]),
        code(framesCommand, "bash"),
        ...layerNames.map(
          (layer) =>
            `<h2>${layer}</h2>` +
            list(
              [...pieces.values()]
                .filter((piece) => piece.layer === layer)
                .map((piece) => link("/frames/" + piece.id, piece.name) + ": " + esc(piece.description)),
            ),
        ),
      ].join("\n")
    case "home":
      return [
        "<h1>Feel the motion of agents</h1>",
        `<p>${esc(SITE_DESCRIPTION)}</p>`,
        `<p>${link("/library", "Explore the library")} · ${link("/docs", "Get started")} · ${link("/components", `${CATALOG_COMPONENTS.length} components`)} · ${link("/blocks", `${orderedBlocks.length} blocks`)} · ${link("/llms.txt", "llms.txt")}</p>`,
        "<h2>Docs</h2>",
        guideLinks(),
        `<h2>${link("/playground", "Playground")}</h2>`,
        list(works.map((work) => link(workHref(work), work.title))),
        `<h2>${link("/recipes", "Recipes")}</h2>`,
        list(recipes.map((entry) => link(recipeHref(entry), entry.title))),
        "<h2>Components</h2>",
        componentIndex(3),
        "<h2>Blocks</h2>",
        blockIndex(3),
        "<h2>Frequently asked questions</h2>",
        ...FAQ.map((q) => `<h3>${esc(q.question)}</h3>\n<p>${esc(q.answer)}</p>`),
      ].join("\n")
    case "components":
      return [`<h1>Components</h1>`, `<p>${esc(meta.description)}</p>`, componentIndex(2)].join("\n")
    case "blocks":
      return [`<h1>Blocks</h1>`, `<p>${esc(meta.description)}</p>`, blockIndex(2)].join("\n")
    case "templates":
      return [`<h1>Templates</h1>`, `<p>${esc(meta.description)}</p>`, list(TEMPLATES.map(itemLink))].join("\n")
    case "playground": {
      const work = meta.work
      return [
        `<h1>${esc(work?.title ?? "Playground")}</h1>`,
        `<p>${esc(meta.description)}</p>`,
        work
          ? `<p>${itemLink(getItem(work.component)!)}</p><p>${link(workSource(work), "Download Solid 2 source")}</p>`
          : list(works.map((entry) => link(workHref(entry), entry.title) + " · " + esc(entry.summary))),
      ].join("\n")
    }
    case "recipes":
      return [
        "<h1>Recipes</h1>",
        `<p>${esc(meta.description)}</p>`,
        ...recipes.map((entry) => `<h2>${link(recipeHref(entry), entry.title)}</h2><p>${esc(entry.summary)}</p>`),
      ].join("\n")
    case "recipe": {
      const recipe = meta.recipe!
      return [
        `<h1>${esc(recipe.title)}</h1>`,
        `<p>${esc(recipe.summary)}</p>`,
        `<p>${link(previewHref(recipe.example), "Try the example")}</p>`,
        `<p>${esc(recipe.tryIt)}</p>`,
        ...recipe.steps.map(([name, text], i) => `<h2 id="step-${i + 1}">${esc(name)}</h2><p>${esc(text)}</p>`),
        "<h2>Built with</h2>",
        list(recipe.parts.map((name) => itemLink(getItem(name)!))),
        `<p>${link(recipeDocs(recipe), "React and Solid source in Markdown")}</p>`,
      ].join("\n")
    }
    case "motion":
      return [`<h1>Motion and sound</h1>`, `<p>${esc(meta.description)}</p>`, list(MOTIONS.map(itemLink))].join("\n")
    case "primitives":
      return [`<h1>Primitives</h1>`, `<p>${esc(meta.description)}</p>`, list(PRIMITIVES.map(itemLink))].join("\n")
    case "fix":
      return [
        `<h1>${esc(meta.crumbs.at(-1)!.name)}</h1>`,
        `<p>${esc(meta.description)}</p>`,
        code(fixSkill.install, "bash"),
        code(fixSkill.prompt, "text"),
        `<p>${link("/docs/mcp#connect", "Connect Sodium MCP")} so your agent can watch the result in a browser.</p>`,
        ...faults.map(
          (fault) =>
            `<h2>${esc(fault.action)}</h2><p>${esc(fault.problem)}</p>${fault.before && `<h3>Before</h3>${code(fault.before, "css")}`}<h3>After</h3>${code(fault.after, "css")}`,
        ),
      ].join("\n")
    case "solid":
      return [
        `<h1>${esc(SOLID_TITLE)}</h1>`,
        `<p>${esc(SOLID_INTRO)}</p>`,
        "<h2>Set up</h2>",
        ...solidSteps(SITE_ORIGIN, "css").flatMap((step) => [
          `<p>${esc(step.title)}</p>`,
          ...step.blocks.map(({ file, text }) => (file ? `<p>${esc(file)}</p>` : "") + code(text, "bash")),
        ]),
        "<h2>Then use it</h2>",
        code(solidUse, "tsx"),
        "<h2>What most apps need first</h2>",
        list(solidPieces.map((name) => itemLink(getItem(name)!))),
        ...solidNotes.map((note) => `<h2 id="${note.id}">${esc(note.title)}</h2><p>${esc(note.text)}</p>`),
        "<h2>Other libraries for Solid 2</h2>",
        list(
          solidLibraries.map((entry) => `${link(entry.href, entry.name)}. ${esc(entry.what)}. ${esc(entry.looks)}.`),
        ),
      ].join("\n")
    case "brand":
      return [
        "<h1>Sodium Brand Kit</h1>",
        "<p>Marks, typography, and warm mineral surfaces for the Sodium website. Copy clean SVGs or CSS tokens directly.</p>",
        list(
          [
            "sodium-mark",
            "sodium-mark-mono",
            "sodium-mark-dark",
            "sodium-lockup-light",
            "sodium-lockup-dark",
            "sodium-app-icon",
          ].map((name) => link(`/brand/${name}.svg`, `${name}.svg`)),
        ),
      ].join("\n")
    case "guide":
      return guideBody(meta)
    case "primitive":
      return primitiveBody(getItem(meta.item!.name)!)
    default:
      return itemBody(getItem(meta.item!.name)!)
  }
}

function page(meta: PageMeta) {
  const crumbs = meta.crumbs.length
    ? `<nav aria-label="Breadcrumb"><ol>${meta.crumbs.map((c) => `<li>${link(c.path, c.name)}</li>`).join("")}</ol></nav>`
    : ""
  return `<div data-prerender>
<header>${link("/", SITE_NAME)} <nav aria-label="Main">${[...SECTIONS, ...LIBRARY_TYPES].map(({ href, label }) => link(href, label)).join(" ")} ${link(REPOSITORY, "Star on GitHub")}</nav></header>
${crumbs}
<main><article>
${body(meta)}
</article></main>
<footer><p>MIT components and blocks on UI SDK, for React and Solid. ${link("/llms.txt", "llms.txt")} · ${link("/recipes", "Recipes")} · ${link("/frames/", "Sodium Frames")} · ${link("/brand", "Brand kit")} · ${link(REPOSITORY, "GitHub")}</p></footer>
</div>`
}

const MANAGED = [
  /\s*<title>[^<]*<\/title>/,
  /\s*<meta\s+name="description"[^>]*>/,
  /\s*<meta\s+name="robots"[^>]*>/,
  /\s*<link\s+rel="canonical"[^>]*>/,
  /\s*<meta\s+property="og:(?:title|description|url|image(?::\w+)?)"[^>]*>/g,
]

function head(template: string, tags: string[]) {
  let html = template
  for (const pattern of MANAGED) html = html.replace(pattern, "")
  return html.replace(/\s*<\/head>/, `\n    ${tags.join("\n    ")}\n  </head>`)
}

type RouteManifest = {
  chunks: Record<string, { file: string; imports: string[]; css: string[] }>
  byFile: Record<string, { imports: string[]; css: string[] }>
  fonts: Record<string, string>
}

let routeManifest: RouteManifest = { chunks: {}, byFile: {}, fonts: {} }
try {
  routeManifest = JSON.parse(
    readFileSync(new URL("../node_modules/.vite/route-manifest.json", import.meta.url), "utf8"),
  )
} catch {}

const emittedModules = new Set(
  Object.keys(routeManifest.byFile).filter((file) => existsSync(new URL(file.slice(1), dist))),
)

function routeAssetTags(template: string, meta: PageMeta) {
  const seenJs = new Set<string>()
  const seenCss = new Set<string>()
  const visit = (file: string) => {
    if (seenJs.has(file)) return
    seenJs.add(file)
    const entry = routeManifest.byFile[file]
    if (!entry) return
    for (const css of entry.css) seenCss.add(css)
    for (const dep of entry.imports) visit(dep)
  }
  for (const key of routeEntryKeys(meta)) {
    const chunk = routeManifest.chunks[key]
    if (!chunk) continue
    for (const css of chunk.css) seenCss.add(css)
    visit(chunk.file)
  }
  const tags: string[] = []
  for (const font of [routeManifest.fonts.archivo, routeManifest.fonts.inter]) {
    if (font && !template.includes(font))
      tags.push(`<link rel="preload" as="font" type="font/woff2" href="${font}" fetchpriority="low" crossorigin />`)
  }
  for (const css of seenCss) {
    if (!template.includes(css)) tags.push(`<link rel="stylesheet" crossorigin href="${css}" />`)
  }
  for (const js of seenJs) {
    if (emittedModules.has(js) && !template.includes(js))
      tags.push(`<link rel="modulepreload" crossorigin href="${js}" />`)
  }
  return tags
}

function render(template: string, meta: PageMeta) {
  const url = absoluteUrl(meta.path)
  const image = socialImage(meta)
  const tags = [
    ...routeAssetTags(template, meta),
    `<title>${esc(meta.title)}</title>`,
    `<meta name="description" content="${esc(meta.description)}" />`,
    `<meta name="robots" content="${ROBOTS}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:title" content="${esc(meta.title)}" />`,
    `<meta property="og:description" content="${esc(meta.description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${image.url}" />`,
    `<meta property="og:image:type" content="${image.type}" />`,
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    `<meta property="og:image:alt" content="${esc(image.alt)}" />`,
    `<meta name="twitter:image" content="${image.url}" />`,
    `<meta name="twitter:image:alt" content="${esc(image.alt)}" />`,
    ...meta.markdown
      .filter((m) => m.href.endsWith(".md"))
      .map((m) => `<link rel="alternate" type="text/markdown" href="${esc(m.href)}" title="${esc(m.title)}" />`),
    `<script type="application/ld+json" data-page="${meta.path}">${structuredData(meta, modified(meta))}</script>`,
  ]
  const first = meta.item ? firstPaint(meta.path, meta.item.name) : ""
  return head(template, tags).replace('<div id="app"></div>', () => `<div id="app">${page(meta)}${first}</div>`)
}

function renderNotFound(template: string) {
  const tags = [
    `<title>${esc(NOT_FOUND_TITLE)}</title>`,
    `<meta name="description" content="${esc(SITE_DESCRIPTION)}" />`,
    '<meta name="robots" content="noindex" />',
  ]
  return head(template, tags).replace(
    '<div id="app"></div>',
    `<div id="app"><div data-prerender><main><h1>Page not found</h1><p>${link("/", "Go home")} · ${link("/components", "Browse components")} · ${link("/docs", "Read the docs")}</p></main></div></div>`,
  )
}

async function write(path: string, content: string | Uint8Array) {
  const file = new URL(path, dist)
  await mkdir(dirname(file.pathname), { recursive: true })
  await writeFile(file, content)
}

const template = await readFile(new URL("index.html", dist), "utf8")
if (!template.includes('<div id="app"></div>'))
  throw new Error("dist/index.html is not a fresh Vite build; run pnpm build")

const fontPackages = [
  "@fontsource-variable/archivo",
  "@fontsource-variable/inter",
  "@fontsource/ibm-plex-mono",
  "@fontsource-variable/geist",
  "@fontsource-variable/geist-mono",
]
const licenses = await Promise.all(
  fontPackages.map(
    async (name) => name + "\n\n" + (await readFile(new URL(import.meta.resolve(name + "/LICENSE")), "utf8")),
  ),
)
await write("font-licenses.txt", licenses.join("\n\n"))

const { firstPaint, close } = await loadFirstPaint()
const paths = sitePaths()
const routeRules = Array.from(redirects, ([from, to]) => {
  if (paths.includes(from) || !paths.includes(to))
    throw new Error(`Invalid page redirect ${from} → ${to}. Update site/lib/redirects.ts.`)
  return `${from} ${to} 301\n${from}/ ${to} 301\n`
})
await write("_redirects", routeRules.join(""))
async function writePage(path: string) {
  const meta = pageMeta(path)
  if (!meta || meta.path !== path) throw new Error(`${path} is not a canonical page`)
  await write(path.endsWith("/") ? path.slice(1) + "index.html" : `${path.slice(1)}.html`, render(template, meta))
  if (meta.kind !== "home") await write(socialImage(meta).path.slice(1), await socialCard(meta))
}
for (let index = 0; index < paths.length; index += 4) await Promise.all(paths.slice(index, index + 4).map(writePage))
await close()
await write("404.html", renderNotFound(template))
await write(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths
  .map((path) => {
    const date = modified(pageMeta(path)!)
    return `  <url><loc>${absoluteUrl(path)}</loc>${date ? `<lastmod>${date}</lastmod>` : ""}</url>`
  })
  .join("\n")}
</urlset>
`,
)
await write(
  "robots.txt",
  `# Sodium docs. Search engines, answer engines and AI agents are welcome.
# Agents: start at ${SITE_ORIGIN}/llms.txt for setup, rules and the component index.
# Every component and block also has Markdown docs at /r/<react|solid>/<name>.md.
User-agent: *
Content-Signal: search=yes, ai-input=yes, ai-train=yes
Allow: /

Sitemap: ${SITE_ORIGIN}/sitemap.xml
`,
)
console.log(`Prerendered ${paths.length} pages, 404.html, sitemap.xml and robots.txt.`)
